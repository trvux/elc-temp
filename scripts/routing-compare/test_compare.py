import json, sys, unicodedata, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import compare as c

NFD = unicodedata.normalize("NFD", "/san-pham/loại")
NFC = unicodedata.normalize("NFC", NFD)
FACTS = c.Facts(ledger={"/cu", "/chet"}, stream={"/cu"}, aliases={"/about", "/about.md"}, static={"/san-pham"})
NONE = (410, None)
TO = (308, "/moi")


def why(kind="stored", source="/cu", nginx=TO, router=TO):
    return c.reason(kind, source, nginx, router, FACTS)


class Variants(unittest.TestCase):
    def test_plain_source(self):
        self.assertEqual(c.variants("/cu"), [("stored", "/cu"), ("slash", "/cu/"), ("md", "/cu.md")])

    def test_nfd_source_also_asked_in_nfc(self):
        kinds = dict(c.variants(NFD))
        self.assertEqual(kinds["stored"], "/san-pham/loa%CC%A3i")
        self.assertEqual(kinds["nfc"], "/san-pham/lo%E1%BA%A1i")

    def test_markdown_source_gets_no_second_suffix_and_encoding_is_kept(self):
        self.assertEqual([k for k, _ in c.variants("/about.md")], ["stored", "slash"])
        self.assertEqual(c.variants("/a%20b")[0], ("stored", "/a%20b"))


class Targets(unittest.TestCase):
    def test_absolute_relative_and_encodings_are_one_target(self):
        self.assertEqual(c.normal_target("https://dienmayelc.com.vn/lo%E1%BA%A1i?elc_cmp=r-1"), "/loại")
        self.assertEqual(c.normal_target(NFD.replace("/san-pham", "")), "/loại")

    def test_other_query_stays(self):
        self.assertEqual(c.normal_target("/moi?k=1&elc_cmp=r-2"), "/moi?k=1")

    def test_other_site_stays_absolute(self):
        self.assertEqual(c.normal_target("https://x.vn/p"), "https://x.vn/p")


class Decisions(unittest.TestCase):
    def test_only_lines_of_this_run(self):
        line = lambda target: json.dumps({"decision": 308, "target": target})
        lines = [line("/moi?elc_cmp=run-1"), line("/khac?elc_cmp=old-1"), line("/khach"), "noise {broken",
                 "0|elc-tem | " + line("/a?k=1&elc_cmp=run-2")]
        self.assertEqual(c.decisions(lines, "run"), {"run-1": "/moi?elc_cmp=run-1", "run-2": "/a?k=1&elc_cmp=run-2"})


class Reasons(unittest.TestCase):
    def test_same_answer_matches(self):
        self.assertIsNone(why())
        self.assertIsNone(why(nginx=NONE, router=(200, None)))
        self.assertIsNone(why(nginx=(308, "https://dienmayelc.com.vn/moi?elc_cmp=r-1"), router=(None, "/moi?elc_cmp=r-1")))

    def test_each_named_reason(self):
        self.assertEqual(why("md", nginx=NONE), "markdown_twin")
        self.assertEqual(why("nfc", NFD, nginx=NONE), "nfd_source")
        self.assertEqual(why(source="/about", router=NONE), "alias_not_in_ledger")
        self.assertEqual(why("md", "/about", router=NONE), "alias_not_in_ledger")
        self.assertEqual(why(source="/san-pham", nginx=NONE), "static_collision")
        self.assertEqual(why(source="/anh.jpg", router=NONE), "image_extension")
        self.assertEqual(why(source="/chet", router=NONE), "not_flattened")

    def test_anything_else_is_unexplained(self):
        self.assertEqual(why(router=(None, "/khac")), "unexplained")
        self.assertEqual(why(router=(None, "/moi?k=1")), "unexplained")
        self.assertEqual(why(router=NONE), "unexplained")
        self.assertEqual(why(nginx=NONE), "unexplained")


class OddSources(unittest.TestCase):
    def test_counts_every_kind(self):
        found = c.odd_sources(["/a%C3%A1", NFD, "/Hoa", "/a.PNG", "/san-pham", "/logo/x.txt", "/binh-thuong"],
                              static_paths={"/san-pham"}, public_files={"/logo/x.txt"})
        self.assertEqual(found, {"percent": ["/a%C3%A1"], "not_nfc": [NFD], "uppercase": ["/Hoa", "/a.PNG"],
                                 "image_extension": ["/a.PNG"], "static_collision": ["/logo/x.txt", "/san-pham"]})

    def test_static_paths_come_from_the_build_manifest(self):
        manifest = {"/(public)/san-pham/page": "", "/(public)/san-pham/[slug]/page": "", "/page": "",
                    "/sitemap.xml/route": "", "/(admin)/admin/(dashboard)/urls/page": ""}
        self.assertEqual(c.static_paths(manifest), {"/", "/san-pham", "/sitemap.xml", "/admin/urls"})


if __name__ == "__main__":
    unittest.main()
