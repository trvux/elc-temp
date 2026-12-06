"""Integration tests against a real Postgres. Off unless LEGACY_GONE_IT=1.

They need the container (default elc-postgres) with a database whose name ends in `_test` (LEGACY_GONE_DB,
default elc_gone_test) that holds the redirect schema, migrations 000001 to 000007 of elc-go. The tests empty
`urls`, `redirects` and `pages` of that database, so they refuse to run on any other name.
"""
import contextlib, io, json, os, subprocess, sys, tempfile, unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).resolve().parent))
import import_googlebot as g
import test_import_googlebot as t

CONTAINER = os.environ.get("LEGACY_GONE_CONTAINER", "elc-postgres")
DATABASE = os.environ.get("LEGACY_GONE_DB", "elc_gone_test")


def sh(sql):
    """Setup and inspection on the test database (the only place these tests write besides the script)."""
    assert DATABASE.endswith("_test")
    r = subprocess.run(["docker", "exec", "-i", CONTAINER, "sh", "-c",
                        f'psql -U "$POSTGRES_USER" -d {DATABASE} -v ON_ERROR_STOP=1 -At -F "|" -q'],
                       input=sql, capture_output=True, text=True, timeout=60)
    if r.returncode:
        raise RuntimeError(r.stderr.strip())
    return [line.split("|") for line in r.stdout.splitlines()]


@unittest.skipUnless(os.environ.get("LEGACY_GONE_IT") == "1", "set LEGACY_GONE_IT=1 to run against Postgres")
class Postgres(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if not DATABASE.endswith("_test"):
            raise unittest.SkipTest("database name must end in _test")
        cls.db = g.PsqlDb(CONTAINER, DATABASE)
        assert cls.db.query("select current_database()") == [[DATABASE]]

    def setUp(self):
        sh("delete from pages; delete from redirects; delete from urls;")
        self.out = Path(tempfile.mkdtemp())

    def env(self, paths):
        env = t.make_env(logs=t.days_of_logs(extra=t.google_410(*paths)))
        env.db = self.db
        return env

    def run_quiet(self, fn, *args, **kw):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = fn(*args, **kw)
        return code, buf.getvalue()

    def load(self, paths):
        env = self.env(paths)
        self.assertEqual(self.run_quiet(g.dry_run, env, self.out, set())[0], 0)
        run = next(self.out.glob("*.json")).stem
        self.assertEqual(self.run_quiet(g.apply, env, self.out, run)[0], 0)
        return env, run

    def rows(self):
        return {p: (s, n) for p, s, n in sh("select path, status, note from urls order by path")}

    def test_apply_inserts_gone_rows_with_the_run_note(self):
        env, run = self.load(["/a", "/b/feed"])
        self.assertEqual(self.rows(), {"/a": ("gone", g.NOTE + run), "/b/feed": ("gone", g.NOTE + run)})
        self.assertEqual(sh("select keep_gone from urls where path = '/a'"), [["f"]])  # keep_gone stays at its default, as the plan says

    def test_apply_again_stops_because_the_list_changed(self):
        env, run = self.load(["/a"])
        code, text = self.run_quiet(g.apply, env, self.out, run)
        self.assertEqual(code, 2)
        self.assertIn("changed", text)
        self.assertEqual(len(self.rows()), 1)

    def test_guard_refuses_a_path_with_published_content_and_nothing_stays(self):
        sh("insert into pages (title, slug, is_published) values ('T', 'guarded', true)")
        env = self.env(["/free"])
        self.run_quiet(g.dry_run, env, self.out, set())
        run = next(self.out.glob("*.json")).stem
        data = json.loads((self.out / f"{run}.json").read_text())
        keys = ["/free", "/guarded"]
        data.update(keys=keys, list_hash=g.list_hash(keys), run=g.make_run(t.NOW, keys))
        (self.out / f"{data['run']}.json").write_text(json.dumps(data))
        result = g.Result()
        result.accepted = {k: "" for k in keys}
        with mock.patch.object(g, "analyze", return_value=result):
            code, text = self.run_quiet(g.apply, env, self.out, data["run"])
        self.assertEqual(code, 1)
        self.assertIn("ROLLBACK", text)
        self.assertEqual(sh("select count(*) from urls where status = 'gone'"), [["0"]])

    def test_content_created_at_a_gone_path_turns_it_live(self):
        self.load(["/hello"])
        sh("insert into pages (title, slug, is_published) values ('T', 'hello', true)")
        self.assertEqual(self.rows()["/hello"][0], "live")

    def test_redirect_added_over_a_gone_path_turns_it_redirect(self):
        self.load(["/old"])
        sh("insert into pages (title, slug, is_published) values ('T', 'new', true)")
        sh("insert into redirects (from_path, to_path) values ('/old', '/new')")
        self.assertEqual(self.rows()["/old"][0], "redirect")

    def test_rollback_deletes_only_rows_still_gone_from_the_run(self):
        env, run = self.load(["/a", "/b", "/c"])
        sh("insert into pages (title, slug, is_published) values ('T', 'a', true)")  # /a -> live
        sh("insert into pages (title, slug, is_published) values ('T', 'dich', true)")
        sh("insert into redirects (from_path, to_path) values ('/b', '/dich')")      # /b -> redirect
        sh("insert into urls (path, status, note) values ('/other', 'gone', 'by hand')")
        code, text = self.run_quiet(g.rollback, env, self.out, run)
        self.assertEqual(code, 1)  # count differs from the file: rolled back
        self.assertEqual(self.rows()["/c"][0], "gone")
        code, text = self.run_quiet(g.rollback, env, self.out, run, allow_missing=True)
        self.assertEqual(code, 0)
        rows = self.rows()
        self.assertNotIn("/c", rows)
        self.assertEqual(rows["/a"][0], "live")
        self.assertEqual(rows["/b"][0], "redirect")
        self.assertEqual(rows["/other"], ("gone", "by hand"))

    def test_rollback_after_a_clean_apply_removes_everything(self):
        env, run = self.load(["/a", "/b"])
        self.assertEqual(self.run_quiet(g.rollback, env, self.out, run)[0], 0)
        self.assertEqual(self.rows(), {})

    def test_session_rollback_leaves_nothing_and_commit_keeps_it(self):
        tx = self.db.transaction()
        self.assertEqual(tx.execute("INSERT INTO urls (path, status, note) VALUES ('/t1', 'gone', 'x') RETURNING path"), [["/t1"]])
        tx.rollback()
        self.assertEqual(self.rows(), {})
        tx = self.db.transaction()
        self.assertEqual(tx.execute("INSERT INTO urls (path, status, note) VALUES ('/t2', 'gone', 'x') RETURNING path"), [["/t2"]])
        self.assertEqual(self.rows(), {})  # not visible to another session before COMMIT
        tx.commit()
        self.assertEqual(list(self.rows()), ["/t2"])

    def test_sql_error_raises_and_session_is_over(self):
        tx = self.db.transaction()
        with self.assertRaises(g.DbError):
            tx.execute("INSERT INTO urls (path, status) VALUES ('no-slash', 'gone')")
        tx.rollback()
        self.assertEqual(self.rows(), {})

    def test_verify_against_a_fake_router_uses_the_run_file(self):
        env, run = self.load(["/a"])
        env.http_status = lambda p: 410
        self.assertEqual(self.run_quiet(g.verify, env, self.out, run)[0], 0)


if __name__ == "__main__":
    unittest.main()
