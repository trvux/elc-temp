import importlib.util
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("inventory", Path(__file__).parent / "inventory.py")
inv = importlib.util.module_from_spec(spec)
spec.loader.exec_module(inv)


def build(content=(), redirects=(), code=(), sitemap=(), gsc=(), probes=None):
    known = inv.collect(list(content), list(redirects), list(code), set(sitemap), set(gsc))
    probes = probes or {}
    return {r["url"]: r for r in inv.classify(known, lambda u: probes.get(u, ("410", "")))}


class ContentSource(unittest.TestCase):
    """Paths come from the database (elc_content_urls), not from a prefix list kept here or in live.py."""

    def test_content_query_reads_the_ledger_function(self):
        self.assertIn("from elc_content_urls()", inv.content_query())

    def test_does_not_load_live_py(self):
        self.assertNotIn("live.py", (Path(__file__).parent / "inventory.py").read_text())

    def test_samples_come_from_a_live_product_path(self):
        got = inv.samples([("products", "/san-pham/b", False, False), ("products", "/san-pham/a", True, False),
                           ("news", "/tin-tuc/a", False, False)])
        self.assertIn("/san-pham/b.md", got)
        self.assertIn("/san-pham/B", got)


class DbStatus(unittest.TestCase):
    def test_states_come_from_content_rows(self):
        rows = build(content=[("news", "/tin-tuc/a", False, False), ("news", "/tin-tuc/b", True, False), ("products", "/san-pham/c", False, True)])
        self.assertEqual(rows["/tin-tuc/a"]["db_status"], "live")
        self.assertEqual(rows["/tin-tuc/b"]["db_status"], "deleted")
        self.assertEqual(rows["/san-pham/c"]["db_status"], "unpublished")

    def test_a_live_row_wins_over_a_deleted_one_on_the_same_url(self):
        rows = build(content=[("brands", "/san-pham/x", False, False), ("products", "/san-pham/x", True, False)])
        self.assertEqual(rows["/san-pham/x"]["db_status"], "live")

    def test_redirect_source_without_content(self):
        rows = build(redirects=[("/cu", "/moi", True)], probes={"/cu": ("308", "/moi"), "/moi": ("200", "")})
        self.assertEqual(rows["/cu"]["db_status"], "redirect")
        self.assertEqual(rows["/cu"]["flags"], "")


class Flags(unittest.TestCase):
    def test_published_page_that_redirects(self):
        rows = build(content=[("news", "/tin-tuc/a", False, False)], sitemap=["/tin-tuc/a"],
                     probes={"/tin-tuc/a": ("308", "/tin-tuc")})
        self.assertIn("live-not-200", rows["/tin-tuc/a"]["flags"])
        self.assertIn("sitemap-not-200", rows["/tin-tuc/a"]["flags"])

    def test_removed_page_without_redirect_is_undecided(self):
        rows = build(content=[("news", "/tin-tuc/a", True, False)])
        self.assertIn("undecided", rows["/tin-tuc/a"]["flags"])

    def test_redirect_into_a_dead_page(self):
        rows = build(redirects=[("/cu", "/chet", True)], probes={"/cu": ("308", "/chet")})
        self.assertIn("redirect-to-not-200", rows["/cu"]["flags"])

    def test_google_knows_a_url_the_db_does_not(self):
        rows = build(gsc=["/la"])
        self.assertIn("unknown-to-db", rows["/la"]["flags"])


class Paths(unittest.TestCase):
    def test_site_urls_are_reduced_to_a_path(self):
        self.assertEqual(inv.to_path("https://dienmayelc.com.vn/a%20b?x=1#y"), "/a b")
        self.assertEqual(inv.to_path("https://dienmayelc.com.vn"), "/")
        self.assertEqual(inv.to_path("https://example.com/x"), "https://example.com/x")

    def test_trailing_slash_is_kept_for_probing_samples(self):
        self.assertEqual(inv.to_path("/a/"), "/a/")


class Diff(unittest.TestCase):
    def test_only_changes_are_reported(self):
        old = [{"url": "/a", "db_status": "live", "code": "200", "location": ""},
               {"url": "/b", "db_status": "live", "code": "200", "location": ""}]
        new = [{"url": "/a", "db_status": "live", "code": "200", "location": ""},
               {"url": "/c", "db_status": "live", "code": "410", "location": ""}]
        self.assertEqual([line.split()[0] for line in inv.diff(old, new)], ["-", "+"])


if __name__ == "__main__":
    unittest.main()
