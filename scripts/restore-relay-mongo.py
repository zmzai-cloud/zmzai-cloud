#!/usr/bin/env python3
"""从旧版或新版 tar.gz 单独恢复 Relay 到全新的本机测试实例。"""
import argparse
from contextlib import contextmanager
import gzip
import json
import os
from pathlib import Path
import re
import shutil
import signal
import socket
import subprocess
import sys
import tarfile
import tempfile
import time
import zlib


TARGET = "relay_restore_test"
REQUIRED = {"balanceaccounts", "balanceledgers"}
# 仅取 Relay 业务集合。共享身份、渠道凭据和安装配置不进入测试实例。
COLLECTIONS = REQUIRED | {
    "balancereservations", "walletorders", "paymentreconciliations",
    "usages", "channelattempts", "modelprices", "adminaudits",
    "modelhealths", "modelprobes", "relayratelimitbuckets",
}


def document_count(path):
    """BSON 文件由带长度前缀的文档串接而成，完整对象由 mongorestore --objcheck 校验。"""
    count = 0
    with path.open("rb") as stream:
        while header := stream.read(4):
            size = int.from_bytes(header, "little")
            if len(header) != 4 or not 5 <= size <= 16 * 1024 * 1024:
                raise ValueError(f"{path.name} 文档长度无效")
            stream.seek(size - 5, os.SEEK_CUR)
            if stream.read(1) != b"\0":
                raise ValueError(f"{path.name} 文档截断")
            count += 1
    return count


def unpack(archive, dump, source):
    directory = dump / source
    directory.mkdir(parents=True)
    allowed = {c + ext for c in COLLECTIONS for ext in (".bson", ".metadata.json")}
    root = None
    # 顺序读取，绝不按归档内的路径、权限或链接解包。
    with gzip.open(archive, "rb") as stream, tarfile.open(fileobj=stream, mode="r|") as tar:
        for item in tar:
            parts = item.name.split("/")
            if not (item.isfile() or item.isdir()) or ".." in parts or "" in parts:
                raise ValueError("归档中含不安全的路径或链接")
            if item.isfile() and parts[-1].startswith("._"):
                continue  # 旧 macOS tar 可能包含 AppleDouble 文件。
            if root is None:
                root = parts[0]
                if not re.fullmatch(r"(mongo|dump)-\d{4}-\d\d-\d\d-\d{4}", root):
                    raise ValueError("无法识别归档目录")
            if parts[0] != root:
                raise ValueError("归档中存在多个备份根目录")
            if len(parts) != 3 or parts[1] != source or parts[2] not in allowed:
                continue
            if not item.isfile():
                raise ValueError("集合文件类型无效")
            with tar.extractfile(item) as src, (directory / parts[2]).open("xb") as dst:
                shutil.copyfileobj(src, dst)
        # tar 的结束块可能早于 gzip 的校验尾部。
        while stream.read(1024 * 1024):
            pass

    counts = {p.stem: document_count(p) for p in directory.glob("*.bson")}
    if not REQUIRED.issubset(counts):
        raise ValueError("缺少 Relay 账户或流水集合")
    for meta in directory.glob("*.metadata.json"):
        name = meta.name.split(".")[0]
        info = json.loads(meta.read_bytes())
        if (name not in counts or not isinstance(info, dict) or info.get("collectionName", name) != name or
                info.get("type", "collection") != "collection" or "viewOn" in (info.get("options") or {})):
            raise ValueError(f"{name} 集合元数据不匹配")
    return counts


@contextmanager
def local_mongod(path, env, database):
    """启动独立的测试进程，每次查询确认 PID，停用 TTL 以保留历史数据。"""
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    if port == 27017:
        raise ValueError("拒绝使用默认端口")
    uri = f"mongodb://127.0.0.1:{port}/?directConnection=true&serverSelectionTimeoutMS=5000"
    with subprocess.Popen(["mongod", "--dbpath", path, "--bind_ip", "127.0.0.1",
                           "--port", str(port), "--nounixsocket", "--wiredTigerCacheSizeGB", "0.25",
                           "--setParameter", "ttlMonitorEnabled=false"],
                          env=env, stdout=subprocess.DEVNULL) as process:
        try:
            for _ in range(300):
                if process.poll() is not None:
                    raise RuntimeError("临时 mongod 启动失败")
                try:
                    with socket.create_connection(("127.0.0.1", port), timeout=0.2):
                        break
                except OSError:
                    time.sleep(0.1)
            else:
                raise TimeoutError("临时 mongod 启动超时")

            def query(js):
                check = f"if (db.serverStatus().pid != {process.pid}) quit(72);\n"
                return subprocess.check_output(
                    ["mongosh", "--quiet", "--norc", uri.replace("/?", f"/{database}?"),
                     "--eval", check + js], env=env, text=True, timeout=60).strip()

            yield uri, query
        finally:
            process.terminate()
            try:
                process.wait(timeout=60)
            except subprocess.TimeoutExpired:
                process.kill()
                raise
        if process.returncode != 0:
            raise RuntimeError("临时 mongod 未正常停机")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--source-db", default="muzhi_production", help="仅指归档内的库名")
    parser.add_argument("--target-dir", required=True, type=Path, help="尚不存在的本地测试数据目录")
    args = parser.parse_args()
    if not re.fullmatch(r"[A-Za-z0-9_-]+", args.source_db) or args.source_db == TARGET:
        parser.error("无效的源库名或与目标同名")
    if args.target_dir.exists():
        parser.error("目标目录已存在")
    signal.signal(signal.SIGTERM, signal.default_int_handler)
    os.umask(0o077)
    with tempfile.TemporaryDirectory() as work:
        dump = Path(work) / "dump"
        expected = unpack(args.archive, dump, args.source_db)
        env = dict(PATH=os.environ["PATH"], HOME=work, TMPDIR=work,
                   MONGOSH_DISABLE_TELEMETRY="1", MONGOSH_DISABLE_UPDATE_CHECK="1")
        args.target_dir.mkdir(mode=0o700)
        with local_mongod(args.target_dir.absolute(), env, TARGET) as (uri, query):
            query("if (db.getCollectionNames().length) quit(73)")
            subprocess.run([
                "mongorestore", "--uri", uri, "--stopOnError", "--objcheck",
                "--numParallelCollections=1", f"--nsFrom={args.source_db}.*", f"--nsTo={TARGET}.*",
                *(f"--nsInclude={args.source_db}.{name}" for name in expected), dump,
            ], env=env, check=True)
            actual = json.loads(query("""
const counts = {};
for (const name of db.getCollectionNames()) counts[name] = db.getCollection(name).countDocuments({});
print(JSON.stringify(counts));
"""))
            if actual != expected:
                raise ValueError("恢复后的集合或文档数量与归档不符")
    print(f"{TARGET} 已恢复并停机，数据目录 {args.target_dir}")
    print(json.dumps(actual, sort_keys=True))


if __name__ == "__main__":
    try:
        main()
    except (OSError, EOFError, ValueError, RuntimeError, tarfile.TarError, zlib.error, subprocess.SubprocessError) as exc:
        sys.exit(f"Relay 恢复失败：{exc}")
