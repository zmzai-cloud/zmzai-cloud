"""Offline recovery drill. No running MongoDB, .env or existing archive is used."""
import io
import json
import os
from pathlib import Path
import runpy
import shutil
import subprocess
import sys
import tarfile
import tempfile
import unittest

if __package__:
    from .test_backup_mongo import private_backup
else:
    from test_backup_mongo import private_backup


SCRIPTS = Path(__file__).resolve().parents[1]
RESTORE = SCRIPTS / "restore-relay-mongo.py"
SOURCE = "fixture_test"
TARGET = "relay_restore_test"
A = "111111111111111111111111"
B = "222222222222222222222222"


helpers = runpy.run_path(str(RESTORE))
local_mongod = helpers["local_mongod"]


class RecoveryTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.archive = self.root / "sample.tar.gz"
        self.target = self.root / "new test database"
        self.env = dict(PATH=os.environ["PATH"], HOME=temp.name, TMPDIR=temp.name,
                        MONGOSH_DISABLE_TELEMETRY="1", MONGOSH_DISABLE_UPDATE_CHECK="1")

    def restore(self):
        return subprocess.run([sys.executable, RESTORE, self.archive, "--source-db", SOURCE,
                               "--target-dir", self.target], env=self.env, capture_output=True,
                              text=True, timeout=120)

    def sample(self, extra=None, omit_ledger=False, payload=b""):
        with tarfile.open(self.archive, "w:gz") as tar:
            prefix = "dump-2026-01-02-0304"
            for other in [f"._{prefix}", f"{prefix}/other/balanceaccounts.bson", f"{prefix}/{SOURCE}/users.bson"]:
                tar.addfile(tarfile.TarInfo(other))
            for name in ("balanceaccounts", "balanceledgers"):
                if omit_ledger and name == "balanceledgers":
                    continue
                info = tarfile.TarInfo(f"dump-2026-01-02-0304/{SOURCE}/{name}.bson")
                info.size = 5
                tar.addfile(info, io.BytesIO(b"\x05\x00\x00\x00\x00"))
            if extra:
                extra.size = len(payload)
                tar.addfile(extra, io.BytesIO(payload))

    def test_legacy_dump_extracts_only_requested_database_and_collections(self):
        self.sample()
        dump = self.root / "dump"
        unpack = helpers["unpack"]
        self.assertEqual(unpack(self.archive, dump, SOURCE), {"balanceaccounts": 1, "balanceledgers": 1})
        self.assertEqual(list(dump.iterdir()), [dump / SOURCE])
        self.assertCountEqual([p.name for p in (dump / SOURCE).iterdir()],
                              ["balanceaccounts.bson", "balanceledgers.bson"])

    def test_reject_existing_target_without_touching_it(self):
        self.sample()
        self.target.mkdir()
        marker = self.target / "keep"
        marker.write_text("untouched")
        self.assertNotEqual(self.restore().returncode, 0)
        self.assertEqual(list(self.target.iterdir()), [marker])
        self.assertEqual(marker.read_text(), "untouched")

    def test_reject_invalid_archives_before_creating_database(self):
        db = f"dump-2026-01-02-0304/{SOURCE}"
        link = tarfile.TarInfo(f"{db}/usages.bson")
        link.type, link.linkname = tarfile.SYMTYPE, "../outside"
        cases = [
            ("missing ledger", None, b""),
            ("bad gzip", None, b""),
            ("traversal", tarfile.TarInfo("../outside"), b""),
            ("link", link, b""),
            ("duplicate", tarfile.TarInfo(f"{db}/balanceaccounts.bson"), b""),
            ("truncated BSON", tarfile.TarInfo(f"{db}/usages.bson"), b"\x09\x00\x00\x00\x00"),
            ("wrong metadata", tarfile.TarInfo(f"{db}/balanceaccounts.metadata.json"),
             b'{"collectionName":"users"}'),
        ]
        for case, extra, payload in cases:
            with self.subTest(case=case):
                self.sample(extra, omit_ledger=case == "missing ledger", payload=payload)
                if case == "bad gzip":
                    self.archive.write_bytes(self.archive.read_bytes()[:-5])
                result = self.restore()
                self.assertNotEqual(result.returncode, 0, result)
                self.assertFalse(self.target.exists())
                self.assertFalse((self.root / "outside").exists())

    def test_real_backup_then_restore_without_source(self):
        source = self.root / "source"
        source.mkdir()
        out = self.root / "archives"
        with local_mongod(source, self.env, SOURCE) as (uri, evaluate):
            evaluate(f"""
const a = ObjectId("{A}"), b = ObjectId("{B}");
db.balanceaccounts.createIndex({{userId:1}}, {{unique:true}});
db.balanceaccounts.insertMany([
  {{userId:a, balanceMicros:750000, reservedMicros:100000}},
  {{userId:b, balanceMicros:300000, reservedMicros:0}}
]);
db.balanceledgers.insertMany([
  {{userId:a, kind:"admin_credit", amountMicros:1000000, balanceBeforeMicros:0, balanceAfterMicros:1000000}},
  {{userId:a, kind:"usage_charge", amountMicros:-250000, balanceBeforeMicros:1000000, balanceAfterMicros:750000}},
  {{userId:b, kind:"admin_credit", amountMicros:300000, balanceBeforeMicros:0, balanceAfterMicros:300000}}
]);
db.balancereservations.insertOne({{userId:a, status:"held", amountMicros:100000, usageId:ObjectId()}});
for (const c of ["users", "sessions", "courses", "orders", "apikeys", "channels", "balanceledgers_extra"])
  db.getCollection(c).insertOne({{unrelated:true}});
""")
            subprocess.run(["bash", private_backup(self.root)], check=True, timeout=60,
                           env=dict(self.env, MONGO_URI=uri, MONGO_DB=SOURCE, BACKUP_DIR=str(out)))

        shutil.rmtree(source)
        self.archive, = out.glob("mongo-*.tar.gz")
        with tarfile.open(self.archive) as tar:
            self.assertTrue(any(name.endswith("/users.bson") for name in tar.getnames()))
        result = self.restore()
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(json.loads(result.stdout.splitlines()[-1]),
                         {"balanceaccounts": 2, "balanceledgers": 3, "balancereservations": 1})
        with local_mongod(self.target, self.env, TARGET) as (_, evaluate):
            actual = json.loads(evaluate("""
print(JSON.stringify({
  databases: db.adminCommand({listDatabases:1}).databases.map(x=>x.name)
    .filter(n=>!["admin","config","local"].includes(n)),
  names: db.getCollectionNames().sort(),
  unique: db.balanceaccounts.getIndexes().some(i=>i.key.userId===1 && i.unique),
  accounts: db.balanceaccounts.find().sort({userId:1}).toArray()
    .map(x=>[x.userId.toHexString(), x.balanceMicros, x.reservedMicros]),
  ledger: db.balanceledgers.find().sort({userId:1, balanceBeforeMicros:1}).toArray()
    .map(x=>[x.userId.toHexString(), x.amountMicros, x.balanceBeforeMicros, x.balanceAfterMicros]),
  held: db.balancereservations.find().toArray().map(x=>[x.userId.toHexString(),x.status,x.amountMicros])
}));
"""))
        self.assertEqual(actual, {
            "databases": [TARGET],
            "names": ["balanceaccounts", "balanceledgers", "balancereservations"],
            "unique": True,
            "accounts": [[A, 750000, 100000], [B, 300000, 0]],
            "ledger": [[A, 1000000, 0, 1000000], [A, -250000, 1000000, 750000], [B, 300000, 0, 300000]],
            "held": [[A, "held", 100000]],
        })


if __name__ == "__main__":
    unittest.main()
