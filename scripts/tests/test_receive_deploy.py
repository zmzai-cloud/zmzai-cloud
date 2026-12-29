"""Offline deploy tests. Only a relocated script with an allowlisted PATH is run."""

import io
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile
import unittest


SOURCE = Path(__file__).resolve().parents[1] / "receive-deploy.sh"
APPS = ("auth", "relay", "hub", "blog", "sandbox", "arena", "data", "memory")
NEXT = "node_modules/next/dist/bin/next"

PNPM = r"""
[[ "$1 $2" == "install --frozen-lockfile" ]] || exit 2
mkdir -p node_modules/next/dist/bin
cp pnpm-lock.yaml node_modules/next/dist/bin/next
echo "$PWD" >> "$STATE/installs"
[[ ! -f "$STATE/fail-install" ]] || exit 3
"""

PM2 = r"""
case "$1" in
  describe) test -f "$STATE/live" ;;
  delete) rm -f "$STATE/live" ;;
  start)
    dir="${!#}"
    [[ "$*" == *"--name $APP --cwd $dir" && "$2" == *"$dir/node_modules/next/dist/bin/next start -p $PORT" ]] || exit 2
    build=$(cat "$dir/.next/BUILD_ID")
    lock=$(cat "$dir/node_modules/next/dist/bin/next")
    echo "start $build $lock" >> "$STATE/events"
    [[ "$build" != "$FAIL_START" ]] || exit 1
    echo "$dir" > "$STATE/live"
    ;;
  save)
    if [[ -f "$STATE/live" ]]; then
      dir=$(cat "$STATE/live")
      build=$(cat "$dir/.next/BUILD_ID")
      echo "save $build" >> "$STATE/events"
      [[ "$build" != "$FAIL_SAVE" ]] || exit 1
      cp "$STATE/live" "$STATE/saved"
    else
      rm -f "$STATE/saved"
    fi
    ;;
  *) exit 2 ;;
esac
"""

CURL = r"""
url="${!#}"
dir=$(cat "$STATE/live")
build=$(cat "$dir/.next/BUILD_ID")
echo "probe $build $url" >> "$STATE/events"
[[ "$build" != "$UNHEALTHY" ]] || { printf 503; exit 0; }
set -- $(cat "$dir/.next/responses")
code=$1
if (( $# > 1 )); then shift; echo "$*" > "$dir/.next/responses"; fi
if [[ "$code" == timeout ]]; then printf 200; exit 28; fi
printf '%s' "$code"
"""


class ReceiveDeploy(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve() / "test"
        self.bin = self.root / "bin"
        self.bin.mkdir(parents=True)
        (self.root / "incoming").mkdir()
        (self.root / "scripts").mkdir()
        targets = [f'"{app}|repo-{app}|{41000+i}|{app}.example.test"' for i, app in enumerate(APPS)]
        (self.root / "scripts/deploy-targets.sh").write_text("DEPLOY_TARGETS=(\n" + "\n".join(targets) + "\n)\n")

        # No inherited PATH, credentials, SSH command, runner home, or real network tools.
        for cmd in ("bash basename cat cp cut grep gzip ln ls mkdir mktemp mv readlink rm sed "
                    "sha256sum stat tail tar touch").split():
            name = "g" + cmd if sys.platform == "darwin" and cmd in ("ln", "mv", "readlink", "sha256sum", "stat") else cmd
            exe = shutil.which(name)
            self.assertIsNotNone(exe, f"missing {name} (on macOS install GNU coreutils)")
            (self.bin / cmd).symlink_to(exe)
        for cmd in ("chown", "flock", "sleep"):
            self.stub(cmd, "exit 0")
        self.stub("date", "echo 1700000000")  # same SHA retried in the same second
        self.stub("su", 'exec bash -c "${!#}"')
        self.stub("pnpm", PNPM)
        self.stub("pm2", PM2)
        self.stub("curl", CURL)

        self.script = self.root / "scripts/receiver-copy.sh"
        script = SOURCE.read_text().replace("/opt/zmzai", str(self.root)).replace("/home/runner", str(self.root))
        script, count = re.subn(r'^RUNNER_PATH=.*$', f'RUNNER_PATH="{self.bin}"', script, flags=re.M)
        self.assertEqual(count, 1)
        self.assertIn(f'ROOT="{self.root}"', script)
        self.script.write_text(script)

    def stub(self, name, body):
        path = self.bin / name
        path.write_text("#!/bin/bash\nset -eu\n" + body + "\n")
        path.chmod(0o755)

    def deploy(self, build, lock, responses="200", *, app="hub", success=True, extra=None, **faults):
        self.state = self.root / app
        self.state.mkdir(exist_ok=True)
        self.current = self.root / "releases" / app / "current"
        self.archive = self.root / "incoming" / f"{app}-{build}.tar.gz"
        files = {".next/BUILD_ID": build, ".next/responses": responses, "package.json": "{}",
                 "pnpm-lock.yaml": lock, **(extra or {})}
        with tarfile.open(self.archive, "w:gz") as package:
            for name, data in files.items():
                if data is None:
                    continue
                entry = tarfile.TarInfo(name)
                entry.size = len(data.encode())
                package.addfile(entry, io.BytesIO(data.encode()))

        result = subprocess.run(
            ["/bin/bash", self.script, "deploy", app, build],
            env={"PATH": str(self.bin), "HOME": str(self.root), "APP": app, "STATE": str(self.state),
                 "FAIL_START": "", "FAIL_SAVE": "", "UNHEALTHY": "", **faults},
            cwd=self.root, capture_output=True, text=True, timeout=15,
        )
        self.output = result.stdout + result.stderr
        self.assertEqual(result.returncode, 0 if success else 1, self.output)
        self.assertEqual(self.archive.exists(), not success, self.output)
        return self.current.resolve()

    def events(self):
        return (self.state / "events").read_text().splitlines()

    def assert_restored(self, old, lock):
        self.assertEqual(self.current.resolve(strict=True), old, self.output)
        self.assertEqual((old / NEXT).read_text(), lock)
        for name in ("live", "saved"):
            self.assertEqual((self.state / name).read_text().strip(), str(old))
        self.assertEqual(self.events()[-3:], [
            f"start a1 {lock}", "probe a1 http://127.0.0.1:41002/api/health", "save a1"])

    def test_public_health_routes_retry_503_instead_of_accepting_homepage(self):
        for i, app in enumerate(APPS):
            with self.subTest(app=app):
                self.deploy("a1", "v1", "503 200", app=app)
                path = "/api/health?deep=1" if app == "blog" else "/api/health"
                probes = [e for e in self.events() if e.startswith("probe ")]
                self.assertEqual(probes, [f"probe a1 http://127.0.0.1:{41000+i}{path}"] * (3 if app == "arena" else 2))

    def test_404_503_redirect_and_incomplete_http_200_never_pass(self):
        old = self.deploy("a1", "v1")
        for build, code in (("b2", "404"), ("c3", "503"), ("d4", "307"), ("e5", "timeout")):
            with self.subTest(code=code):
                self.deploy(build, "v2", code, success=False)
                self.assert_restored(old, "v1")
                self.assertEqual(sum(e.startswith(f"probe {build} ") for e in self.events()), 8)
                self.assertNotIn(f"save {build}", self.events())

    def test_arena_requires_two_consecutive_200s(self):
        self.deploy("a1", "v1", "200 503 200 200", app="arena")
        self.assertEqual(sum(e.startswith("probe ") for e in self.events()), 4)

    def test_pm2_start_and_save_failures_restore_old_code_and_modules(self):
        old = self.deploy("a1", "v1")
        self.deploy("b2", "v2", success=False, FAIL_START="b2")
        self.assertIn("start b2 v2", self.events())
        self.assert_restored(old, "v1")
        self.deploy("c3", "v3", success=False, FAIL_SAVE="c3")
        self.assert_restored(old, "v1")

    def test_no_previous_release_clears_failed_current_and_process(self):
        self.deploy("a1", "v1", "503", success=False)
        self.assertIn("无可用回滚目标", self.output)
        self.assertFalse(self.current.is_symlink())
        self.assertFalse((self.state / "live").exists())
        self.assertFalse((self.state / "saved").exists())
        status = subprocess.check_output(
            ["/bin/bash", self.script, "status", "hub"], text=True, cwd=self.root,
            env={"PATH": str(self.bin), "HOME": str(self.root), "STATE": str(self.state)},
        )
        self.assertIn("current=none", status)

    def test_legacy_directory_restored_and_rechecked(self):
        legacy = self.root / "repo-hub"
        (legacy / ".next").mkdir(parents=True)
        (legacy / ".next/BUILD_ID").write_text("a1")
        (legacy / ".next/responses").write_text("200")
        (legacy / NEXT).parent.mkdir(parents=True)
        (legacy / NEXT).write_text("legacy")
        self.deploy("b2", "v2", "503", success=False)
        self.assert_restored(legacy, "legacy")

    def test_migration_preserves_existing_shared_modules_and_avoids_parent_workspace(self):
        shared = self.root / "apps/hub"
        (shared / NEXT).parent.mkdir(parents=True)
        (shared / NEXT).write_text("v1")
        (shared / "pnpm-workspace.yaml").write_text("packages: ['**']")
        old = self.root / "releases/hub/a1-100"
        (old / ".next").mkdir(parents=True)
        (old / ".next/BUILD_ID").write_text("a1")
        (old / ".next/responses").write_text("200")
        (old / "node_modules").symlink_to(shared / "node_modules")
        (old.parent / "current").symlink_to(old)
        self.deploy("b2", "v2", success=False, FAIL_START="b2")
        self.assert_restored(old, "v1")
        install_dir = Path((self.state / "installs").read_text().strip())
        self.assertNotIn(shared, install_dir.parents)

    def test_failed_rollback_is_reported_even_when_pm2_started(self):
        old = self.deploy("a1", "v1")
        self.deploy("b2", "v2", "503", success=False, UNHEALTHY="a1")
        self.assertEqual(self.current.resolve(), old)
        self.assertIn("回滚失败", self.output)
        self.assertNotIn("已回滚", self.output)
        self.assertIn("probe a1", self.events()[-1])

    def test_rollback_start_failure_is_not_reported_as_recovery(self):
        old = self.deploy("a1", "v1")
        self.deploy("b2", "v2", "503", success=False, FAIL_START="a1")
        self.assertEqual(self.current.resolve(), old)
        self.assertEqual(self.events()[-1], "start a1 v1")
        self.assertIn("回滚失败", self.output)
        self.assertNotIn("已回滚", self.output)

    def test_missing_lockfile_never_reaches_pm2(self):
        old = self.deploy("a1", "v1")
        before = self.events()
        self.deploy("b2", None, success=False)
        self.assertEqual(self.current.resolve(), old)
        self.assertEqual(self.events(), before)

    def test_failed_install_cannot_modify_or_poison_running_dependencies(self):
        old = self.deploy("a1", "v1")
        (self.state / "fail-install").touch()
        self.deploy("b2", "v2", success=False)
        self.assertEqual(self.current.resolve(), old)
        self.assertEqual((old / NEXT).read_text(), "v1")
        self.assertNotIn("start b2 v2", self.events())
        (self.state / "fail-install").unlink()
        self.deploy("b2", "v2")
        self.assertEqual(len((self.state / "installs").read_text().splitlines()), 3)

    def test_reuse_only_for_same_application_and_install_inputs(self):
        first = self.deploy("a1", "v1")
        again = self.deploy("a1", "v1")
        self.assertNotEqual(first, again)
        self.assertEqual((first / NEXT).resolve(strict=True), (again / NEXT).resolve(strict=True))
        self.assertEqual(len((self.state / "installs").read_text().splitlines()), 1)
        changed = self.deploy("b2", "v1", extra={"pnpm-workspace.yaml": "packages: []"})
        self.assertNotEqual((first / NEXT).resolve(), (changed / NEXT).resolve())
        other = self.deploy("a1", "v1", app="relay")
        self.assertNotEqual((first / NEXT).resolve(), (other / NEXT).resolve())

    def test_retention_keeps_shared_dependencies_until_last_reference_expires(self):
        first = self.deploy("a1", "v1")
        shared = (first / "node_modules").resolve()
        retained = self.deploy("b2", "v1")
        third = self.deploy("c3", "v2")
        fourth = self.deploy("d4", "v3")
        self.assertFalse(first.exists())
        self.assertEqual((retained / NEXT).read_text(), "v1")
        self.deploy("e5", "v4")
        self.assertFalse(shared.exists())
        self.assertEqual((third / NEXT).read_text(), "v2")
        self.assertEqual((fourth / NEXT).read_text(), "v3")


if __name__ == "__main__":
    unittest.main(verbosity=2)
