"""No MongoDB required. All archives, paths and injected failures are private."""
from pathlib import Path
import os
import shlex
import shutil
import subprocess
import tarfile
import tempfile
import unittest


SCRIPT = Path(__file__).resolve().parents[1] / "backup-mongo.sh"
STAMP = "2026-01-02-0304"


def private_backup(work):
    """Redirect even the default directory identity check to a private cron fixture."""
    script = work / "backup-mongo.sh"
    code = SCRIPT.read_text()
    if "/opt/backups" not in code:
        raise RuntimeError("Cannot isolate the cron directory")
    script.write_text(code.replace("/opt/backups", shlex.quote(str(work / "cron"))))
    return script


class BackupTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        work = Path(temp.name)
        self.script = private_backup(work)
        self.cron = work / "cron"
        self.out = work / "test backups"
        self.out.mkdir()
        self.old = self.out / "mongo-2000-01-01-0300.tar.gz"
        self.old.write_bytes(b"previous")
        os.utime(self.old, (946684800, 946684800))
        self.new = self.out / f"mongo-{STAMP}.tar.gz"
        self.env = dict(PATH=f"{work}:/usr/bin:/bin", BACKUP_DIR=str(self.out),
                        MONGO_DB="fixture", MONGO_URI="mongodb://127.0.0.1:1")
        self.bin = work
        self.stub("date", f"echo {STAMP}")
        self.stub("mongodump", """
for arg in "$@"; do
    case "$arg" in --out=*) dest=${arg#*=};; --db=*) db=${arg#*=};; esac
done
mkdir -p "$dest/$db"
touch "$dest/$db/empty.bson"
if [ "$MODE" != empty ]; then
    printf sample > "$dest/$db/balanceaccounts.bson"
fi
if [ "$MODE" = dump_error ]; then exit 23; fi
""")

    def stub(self, name, body):
        command = self.bin / name
        command.write_text("#!/bin/bash\nset -eu\n" + body + "\n")
        command.chmod(0o700)

    def backup(self, mode, env=None):
        settings = self.env if env is None else env
        return subprocess.run(["bash", self.script], cwd=self.bin, env=dict(settings, MODE=mode),
                              capture_output=True, text=True, timeout=15)

    def assert_protected(self, mode, env=None):
        result = self.backup(mode, env)
        self.assertNotEqual(result.returncode, 0, result)
        self.assertEqual(self.old.read_bytes(), b"previous")
        self.assertEqual(list(self.out.iterdir()), [self.old])
        self.assertTrue(result.stderr)

    def test_nondefault_source_requires_separate_directory(self):
        self.cron.symlink_to(self.out, target_is_directory=True)
        alias = self.bin / "alias"
        alias.symlink_to(self.out, target_is_directory=True)
        for source in ("MONGO_URI", "MONGO_DB"):
            for path in (None, "", str(self.cron), str(self.out), str(alias), "./cron/", "alias/../cron"):
                with self.subTest(source=source, directory=path):
                    env = {"PATH": self.env["PATH"], source: self.env[source]}
                    if path is not None:
                        env["BACKUP_DIR"] = path
                    self.assert_protected("ok", env)

    def test_original_cron_rotates_its_own_archives(self):
        self.cron.symlink_to(self.out, target_is_directory=True)
        result = self.backup("ok", {"PATH": self.env["PATH"]})
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(list(self.out.iterdir()), [self.new])
        with tarfile.open(self.new) as archive:
            self.assertIn(f"mongo-{STAMP}/muzhi_production/balanceaccounts.bson", archive.getnames())

    def test_partial_dump_failure(self):
        self.assert_protected("dump_error")

    def test_no_data(self):
        self.assert_protected("empty")

    def test_partial_tar_failure(self):
        self.stub("tar", 'printf partial > "$2"; exit 24')
        self.assert_protected("tar_error")

    def test_corrupt_tar_despite_zero_exit(self):
        self.stub("tar", f"""
if [[ $1 == *c* ]]; then printf partial > "$2"; exit 0; fi
exec "{shutil.which('tar')}" "$@"
""")
        self.assert_protected("corrupt")

    def test_valid_tar_missing_a_collection(self):
        tar = shutil.which("tar")
        self.stub("tar", f"""
if [[ $1 == *c* ]]; then
    exec "{tar}" -czf "$2" -C "$4" "$5/fixture/balanceaccounts.bson"
fi
exec "{tar}" "$@"
""")
        self.assert_protected("missing")

    def test_same_minute_never_overwrites(self):
        self.new.write_bytes(b"already published")
        self.assertNotEqual(self.backup("ok").returncode, 0)
        self.assertEqual(self.new.read_bytes(), b"already published")
        self.assertEqual(self.old.read_bytes(), b"previous")
        self.assertCountEqual(self.out.iterdir(), [self.old, self.new])

    def test_success_publishes_private_archive_then_rotates_only_here(self):
        unrelated = self.out / "mongo-keep-my-db-copy.tar.gz"
        shutil.copy2(self.old, unrelated)
        nested = self.out / "another-product"
        nested.mkdir()
        shutil.copy2(self.old, nested / self.old.name)
        recent = self.out / "mongo-2026-01-01-0304.tar.gz"
        recent.write_bytes(b"recent")
        result = self.backup("ok")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertCountEqual(self.out.iterdir(), [unrelated, nested, recent, self.new])
        self.assertEqual((nested / self.old.name).read_bytes(), b"previous")
        self.assertEqual(recent.read_bytes(), b"recent")
        self.assertEqual(self.new.stat().st_mode & 0o077, 0)
        with tarfile.open(self.new, "r:gz") as archive:
            name = f"mongo-{STAMP}/fixture/balanceaccounts.bson"
            self.assertEqual(archive.extractfile(name).read(), b"sample")


if __name__ == "__main__":
    unittest.main()
