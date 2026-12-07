import importlib.util
import json
import os
import re
import stat
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parent.parent
DEPLOY_YML = (ROOT / ".github/workflows/deploy.yml").read_text()


def load():
    spec = importlib.util.spec_from_file_location("write_ecosystem", HERE / "write-ecosystem.py")
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


eco = load()
HOME = "/home/deploy"


def app(env):
    return eco.config(env, HOME)["apps"][0]


class Routing(unittest.TestCase):
    def test_unset_is_on_the_state_production_has_today(self):
        self.assertEqual(app({})["env"]["ROUTING"], "on")

    def test_empty_is_on(self):
        # An unset Actions variable reaches the server as an empty string.
        self.assertEqual(app({"ROUTING": ""})["env"]["ROUTING"], "on")

    def test_each_mode_is_written_as_given(self):
        for mode in ("off", "on", "enforce"):
            self.assertEqual(app({"ROUTING": mode})["env"]["ROUTING"], mode)

    def test_unknown_value_stops_the_deploy(self):
        for bad in ("ON", "true", "enforced", " enforce"):
            with self.assertRaises(SystemExit, msg=bad):
                eco.config({"ROUTING": bad}, HOME)

    def test_never_enforce_by_default(self):
        self.assertNotEqual(app({})["env"]["ROUTING"], "enforce")


class Process(unittest.TestCase):
    def test_one_forked_instance_like_the_server(self):
        a = app({})
        self.assertEqual((a["instances"], a["exec_mode"]), (1, "fork"))

    def test_env_keeps_the_rest(self):
        env = app({"GOOGLE_SERVICE_ACCOUNT_JSON": "g", "NEXT_SERVER_ACTIONS_ENCRYPTION_KEY": "k"})["env"]
        self.assertEqual(env["PORT"], "3000")
        self.assertEqual(env["HOSTNAME"], "127.0.0.1")
        self.assertEqual(env["GO_API_URL"], "http://localhost:8090")
        self.assertEqual(env["ROUTING_SNAPSHOT"], f"{HOME}/.elc-routing/table.json")
        self.assertEqual(env["GOOGLE_SERVICE_ACCOUNT_JSON"], "g")
        self.assertEqual(env["NEXT_SERVER_ACTIONS_ENCRYPTION_KEY"], "k")


class Writes(unittest.TestCase):
    def test_file_is_private_and_holds_routing(self):
        with tempfile.TemporaryDirectory() as tmp:
            target = Path(tmp) / "ecosystem.config.js"
            target.write_text("old")
            target.chmod(0o644)
            eco.write(target, {"ROUTING": "enforce"}, HOME)
            self.assertEqual(stat.S_IMODE(target.stat().st_mode), 0o600)
            text = target.read_text()
            self.assertTrue(text.startswith("module.exports = "))
            self.assertEqual(json.loads(text[len("module.exports = "):].rstrip().rstrip(";"))["apps"][0]["env"]["ROUTING"], "enforce")

    def test_check_only_validates(self):
        with tempfile.TemporaryDirectory() as tmp:
            cwd = os.getcwd()
            os.chdir(tmp)
            try:
                self.assertEqual(eco.main(["--check"], {"ROUTING": "enforce"}), 0)
                self.assertEqual(os.listdir(tmp), [])
                with self.assertRaises(SystemExit):
                    eco.main(["--check"], {"ROUTING": "nope"})
            finally:
                os.chdir(cwd)


class Workflow(unittest.TestCase):
    """deploy.yml reads ROUTING from the Actions variable and always starts pm2 from the written file."""

    def restart_script(self):
        # From the restart step to the next step, or to the end of the file when it is the last one.
        return DEPLOY_YML.split("- name: Restart PM2 on VPS", 1)[1].split("\n      - name: ", 1)[0]

    def test_nothing_ships_or_tests_live_py(self):
        # 1.6 (elc-temp#69): the nginx allowlist generator and its timer are gone; the router decides.
        self.assertNotIn("nginx-live", DEPLOY_YML)

    def test_routing_comes_from_the_actions_variable(self):
        self.assertIn("ROUTING: ${{ vars.ROUTING }}", self.restart_script())
        self.assertRegex(self.restart_script(), r"envs: [^\n]*\bROUTING\b")

    def test_routing_is_checked_before_rsync(self):
        before_rsync = DEPLOY_YML.split("- name: Deploy to VPS via Rsync", 1)[0]
        self.assertIn("write-ecosystem.py --check", before_rsync)
        self.assertIn("ROUTING: ${{ vars.ROUTING }}", before_rsync)

    def test_script_is_shipped_with_the_build(self):
        self.assertRegex(DEPLOY_YML, r"cp scripts/deploy/write-ecosystem\.py \.next/standalone/")

    def test_file_is_written_before_any_pm2_call(self):
        script = self.restart_script()
        self.assertLess(script.index("python3 -I write-ecosystem.py"), script.index("pm2 describe"))

    def test_every_pm2_start_uses_the_written_file(self):
        code = "\n".join(l for l in self.restart_script().splitlines() if not l.lstrip().startswith("#"))
        starts = re.findall(r"pm2 start\b[^\n)]*", code)
        self.assertGreaterEqual(len(starts), 2, "reload fallback and first deploy both start")
        for call in starts:
            self.assertIn("ecosystem.config.js", call)

    def test_no_inline_config_left(self):
        self.assertNotIn('"exec_mode"', DEPLOY_YML)


if __name__ == "__main__":
    unittest.main()
