import os
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).parent / "install-live.sh"

# A fake systemctl: the timer's state comes from TIMER_ENABLED / TIMER_ACTIVE (yes or no),
# every call is logged, `start` can be made to fail with START_RC.
SYSTEMCTL = """#!/bin/sh
echo "$*" >> "$CALLS"
case "$1" in
  is-enabled) [ "$TIMER_ENABLED" = yes ] ;;
  is-active) [ "$TIMER_ACTIVE" = yes ] ;;
  show) echo inactive ;;
  start) exit "${START_RC:-0}" ;;
esac
"""


class InstallLive(unittest.TestCase):
    def run_script(self, enabled="yes", active="yes", start_rc=0, new="new", old="old"):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        root = Path(tmp.name)
        bin_dir = root / "bin"
        bin_dir.mkdir()
        for name, body in (("systemctl", SYSTEMCTL), ("journalctl", "#!/bin/sh\nexit 0\n")):
            (bin_dir / name).write_text(body)
            (bin_dir / name).chmod(0o755)
        live_dir = root / "live"
        live_dir.mkdir()
        (live_dir / "live.py").write_text(old)
        (root / "live.py.new").write_text(new)
        calls = root / "calls"
        env = {
            **os.environ,
            "PATH": f"{bin_dir}:{os.environ['PATH']}",
            "LIVE_DIR": str(live_dir),
            "CALLS": str(calls),
            "TIMER_ENABLED": enabled,
            "TIMER_ACTIVE": active,
            "START_RC": str(start_rc),
        }
        done = subprocess.run(
            ["bash", str(SCRIPT), str(root / "live.py.new")], env=env, capture_output=True, text=True
        )
        started = calls.exists() and "start elc-nginx-live.service" in calls.read_text()
        return done, started, (live_dir / "live.py").read_text()

    def test_timer_enabled_runs_the_service(self):
        done, started, live = self.run_script(enabled="yes", active="yes")
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertTrue(started)
        self.assertEqual(live, "new")

    def test_timer_enabled_but_stopped_still_runs_the_service(self):
        _, started, _ = self.run_script(enabled="yes", active="no")
        self.assertTrue(started)

    def test_timer_running_but_not_enabled_still_runs_the_service(self):
        _, started, _ = self.run_script(enabled="no", active="yes")
        self.assertTrue(started)

    def test_timer_off_does_not_start_the_service_and_deploy_stays_green(self):
        done, started, live = self.run_script(enabled="no", active="no")
        self.assertEqual(done.returncode, 0, done.stderr)
        self.assertFalse(started)
        self.assertEqual(live, "new", "the new live.py is still put in place")
        self.assertIn("elc-nginx-live.timer", done.stdout + done.stderr)

    def test_failing_service_still_fails_the_deploy_and_restores_the_old_file(self):
        done, started, live = self.run_script(start_rc=1)
        self.assertEqual(done.returncode, 1)
        self.assertTrue(started)
        self.assertEqual(live, "old")


if __name__ == "__main__":
    unittest.main()
