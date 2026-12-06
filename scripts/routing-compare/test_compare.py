import contextlib, io, json, sys, tempfile, threading, unicodedata, unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import compare as c

NFD = unicodedata.normalize("NFD", "/san-pham/loại")
NFC = unicodedata.normalize("NFC", NFD)
FACTS = c.Facts(ledger={"/cu", "/chet"}, stream={"/cu"}, aliases={"/about": "/gioi-thieu", "/about.md": "/gioi-thieu.md"},
                static={"/san-pham"})
NONE = (410, None)
TO = (308, "/moi")


def why(kind="stored", source="/cu", nginx=TO, router=TO, stored="/moi"):
    return c.reason(kind, source, nginx, router, FACTS, stored)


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
        self.assertEqual(why("md", nginx=NONE, router=(None, "/moi.md")), "markdown_twin")
        self.assertEqual(why("nfc", NFD, nginx=NONE), "nfd_source")
        self.assertEqual(why(source="/about", nginx=(308, "/gioi-thieu"), router=NONE), "alias_not_in_ledger")
        self.assertEqual(why("md", "/about", nginx=(308, "/gioi-thieu.md"), router=NONE), "alias_not_in_ledger")
        self.assertEqual(why(source="/san-pham", nginx=NONE), "static_collision")
        self.assertEqual(why(source="/anh.jpg", router=NONE), "image_extension")

    def test_markdown_twin_only_for_the_twin_of_the_stored_target(self):
        twin = lambda stored, target: why("md", nginx=NONE, router=(None, target), stored=stored)
        self.assertEqual(twin("/", "/index.md"), "markdown_twin")
        self.assertEqual(twin("https://x.vn/p", "https://x.vn/p"), "markdown_twin")
        self.assertEqual(twin("/d?k=1&elc_cmp=r-1", "/d?k=1&elc_cmp=r-3"), "markdown_twin")
        self.assertEqual(twin("/moi", "/trang-sai"), "unexplained")
        self.assertEqual(twin("/moi", "/moi"), "unexplained")
        self.assertEqual(twin(None, "/moi.md"), "unexplained")
        for status in (200, 404, 429):
            self.assertEqual(why("md", nginx=(status, None), router=(None, "/moi.md")), "unexplained", status)

    def test_alias_only_while_the_ledger_does_not_have_it(self):
        silent = lambda facts, to: c.reason("stored", "/about", (308, to), NONE, facts, to)
        self.assertEqual(silent(FACTS, "/bat-ky"), "unexplained")
        for known in (FACTS._replace(ledger={"/about"}), FACTS._replace(stream={"/about"})):
            self.assertEqual(silent(known, "/gioi-thieu"), "unexplained")

    def test_nfd_source_only_towards_the_stored_target(self):
        self.assertEqual(why("nfc", NFD, nginx=NONE, router=(None, "/sai")), "unexplained")

    def test_anything_else_is_unexplained(self):
        self.assertEqual(why(router=(None, "/khac")), "unexplained")
        self.assertEqual(why(router=(None, "/moi?k=1")), "unexplained")
        self.assertEqual(why(router=NONE), "unexplained")
        self.assertEqual(why(source="/chet", router=NONE), "unexplained")
        self.assertEqual(why(nginx=NONE), "unexplained")


LEDGER = {"/song": ("live", False), "/cu": ("redirect", False), "/mat": ("gone", False), "/nhap": ("draft", False),
          "/nhap-giu": ("draft", True), "/huy": ("undecided", False)}
JFACTS = FACTS._replace(ledger_status=LEDGER, static={"/san-pham", "/file.svg", "/robots.txt", "/admin"})
R = lambda kind="pass", target=None: c.Router(kind, target)
OK200 = (200, None)


def judged(path, nginx, router=None, nxt=OK200, stored=None):
    return c.judge(path, nginx, router or R(), nxt, JFACTS, stored)


class Judge(unittest.TestCase):
    def test_same_answer_matches(self):
        self.assertIsNone(judged("/song", OK200))
        self.assertIsNone(judged("/.well-known/x", (404, None), nxt=(404, None)))
        self.assertIsNone(judged("/admin", (307, "/login"), nxt=(307, "/login")))
        self.assertIsNone(judged("/mat", NONE, R("410")))

    def test_a_live_page_is_never_changed_by_the_router(self):
        for kind in ("308", "404", "410"):
            self.assertEqual(judged("/song", OK200, R(kind, "/x" if kind == "308" else None)), "live_broken", kind)
        self.assertEqual(judged("/song", OK200, nxt=(404, None)), "live_not_200")
        self.assertEqual(judged("/song", OK200, nxt=(503, None)), "live_not_200")

    def test_410_to_404_has_a_named_reason(self):
        nxt = (404, None)
        self.assertEqual(judged("/la", NONE, nxt=nxt), "no_row")
        self.assertEqual(judged("/huy", NONE, nxt=nxt), "undecided")
        self.assertEqual(judged("/nhap", NONE, nxt=nxt), "draft")
        self.assertEqual(judged("/SAN-PHAM/x", NONE, nxt=nxt), "uppercase")
        self.assertEqual(judged("/san-pham/Abc", NONE, nxt=nxt), "uppercase")
        self.assertEqual(judged("/x.php", NONE, R("404"), nxt=nxt), "probe_pattern")

    def test_uppercase_is_looked_for_in_the_decoded_path_and_as_nginx_does(self):
        nxt = (404, None)
        self.assertEqual(judged("/%C3%A1", NONE, nxt=nxt), "no_row")
        self.assertEqual(judged("/a/Bcd", NONE, nxt=nxt), "no_row")
        self.assertEqual(judged("/%41bc", NONE, nxt=nxt), "uppercase")

    def test_markdown_twin_follows_its_page(self):
        nxt = (404, None)
        self.assertEqual(judged("/nhap.md", NONE, nxt=nxt), "draft")
        self.assertEqual(judged("/huy.md", NONE, nxt=nxt), "undecided")
        self.assertEqual(judged("/la.md", NONE, nxt=nxt), "no_row")
        self.assertEqual(judged("/cu.md", NONE, R("308", "/moi.md"), nxt=nxt, stored="/moi"), "markdown_twin")

    def test_rows_that_should_have_given_410_or_a_page_are_unexplained(self):
        nxt = (404, None)
        for path in ("/song", "/cu", "/mat", "/nhap-giu"):
            self.assertEqual(judged(path, NONE, nxt=nxt), "unexplained", path)
        self.assertEqual(judged("/la", NONE, nxt=OK200), "unexplained")

    def test_code_routes_win_over_the_old_allowlist(self):
        self.assertEqual(judged("/file.svg", NONE, nxt=OK200), "static_route")
        self.assertEqual(judged("/san-pham/", NONE, nxt=OK200), "slash_variant")
        self.assertEqual(judged("/robots.txt/", NONE, nxt=OK200), "slash_variant")
        self.assertEqual(judged("/agent-md/gone", NONE, nxt=OK200), "agent_md_external")

    def test_errors(self):
        self.assertEqual(judged("/la", NONE, nxt=(500, None)), "server_error")
        self.assertIsNone(judged("/mat", NONE, R("410"), nxt=(500, None)))
        self.assertEqual(judged("/x", (400, None), nxt=(404, None)), "nginx_only")
        self.assertEqual(judged("/x", (444, None), nxt=(404, None)), "nginx_only")
        self.assertEqual(judged("/x", (403, None), nxt=OK200), "unexplained")

    def test_redirects_go_to_the_0_3_rules(self):
        self.assertIsNone(judged("/cu", TO, R("308", "/moi"), nxt=(404, None)))
        self.assertEqual(judged("/cu", TO, R("308", "/khac"), nxt=(404, None)), "unexplained")
        self.assertEqual(judged("/about", (308, "/gioi-thieu"), nxt=(404, None)), "alias_not_in_ledger")

    def test_nothing_raises_on_odd_paths(self):
        for path in ("/%E0%A4%A", "/" + "a" * 2100, "/%00", "/\u1ea1\u0301"):
            self.assertIn(judged(path, NONE, nxt=(404, None)), ("no_row", "uppercase", "unexplained"), path)

    def test_these_reasons_can_never_be_approved(self):
        self.assertEqual(c.NEVER_APPROVED, {"live_broken", "live_not_200", "unexplained"})


class DecisionsByMark(unittest.TestCase):
    def test_any_decision_by_its_mark(self):
        lines = [
            json.dumps({"decision": 410, "path": "/a", "mark": "run-1"}),
            json.dumps({"decision": 404, "path": "/b", "mark": "run-2"}),
            json.dumps({"decision": 308, "path": "/c", "target": "/d?elc_cmp=run-3", "mark": "run-3"}),
            json.dumps({"decision": "pass", "reason": "target-not-found", "wanted": "/z", "path": "/e", "mark": "run-4"}),
            json.dumps({"decision": 410, "path": "/a", "mark": "old-1"}),
            json.dumps({"decision": 410, "path": "/a"}),
            "0|elc-tem | " + json.dumps({"decision": 410, "path": "/f", "mark": "run-5"}),
            "noise {broken",
        ]
        got = c.decisions_by_mark(lines, "run")
        self.assertEqual(got, {"run-1": R("410"), "run-2": R("404"), "run-3": R("308", "/d?elc_cmp=run-3"),
                               "run-4": R("target-not-found", "/z"), "run-5": R("410")})


ACCESS = [
    '1.2.3.4 - - [22/Nov/2026:10:00:00 +0700] "GET /san-pham/may?x=1 HTTP/2.0" 200 5 "-" "Mozilla/5.0"',
    '1.2.3.4 - - [22/Nov/2026:10:00:01 +0700] "HEAD /san-pham/may HTTP/2.0" 200 0 "-" "Googlebot"',
    '1.2.3.4 - - [06/Dec/2026:10:00:01 +0700] "GET /m\\xC3\\xA1y HTTP/1.1" 410 5 "-" "curl/8"',
    '1.2.3.4 - - [06/Dec/2026:10:00:02 +0700] "POST /x HTTP/1.1" 200 5 "-" "curl/8"',
    '1.2.3.4 - - [06/Dec/2026:10:00:03 +0700] "GET http://evil.vn/x HTTP/1.1" 400 5 "-" "curl/8"',
    '1.2.3.4 - - [06/Dec/2026:10:00:04 +0700] "GET /tool HTTP/1.1" 200 5 "-" "elc-routing-compare"',
    '1.2.3.4 - - [06/Dec/2026:10:00:05 +0700] "\\x16\\x03\\x01" 400 0 "-" "-"',
    "garbage",
]


class LogPaths(unittest.TestCase):
    def test_counts_get_and_head_paths_without_query_or_our_tools(self):
        paths, days = c.log_paths(ACCESS, ("elc-routing-compare",))
        self.assertEqual(paths, {"/san-pham/may": 2, "/m%C3%A1y": 1})
        self.assertEqual([d.isoformat() for d in days], ["2026-11-22", "2026-12-06"])

    def test_no_usable_line_gives_no_range(self):
        self.assertEqual(c.log_paths(["garbage"], ())[1], None)


class InventoryPaths(unittest.TestCase):
    def test_reads_the_url_column_and_leaves_other_sites_out(self):
        text = "url,db_status\n/san-pham/may,live\nhttps://dienmayelc.com.vn/a?b=1,live\nhttps://x.vn/p,none\n,none\n"
        self.assertEqual(c.inventory_paths(text), {"/san-pham/may", "/a"})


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


class Run(unittest.TestCase):
    """main() against stand-ins for nginx, Next, elc-go and the pm2 log."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)
        self.log = self.dir / "out.log"
        self.log.write_text("old line\n")
        self.nginx = {"/cu": "/moi", "/cu/": "/moi"}
        self.router = {"/cu": "/moi"}
        self.broken = set()
        (self.dir / ".next/server").mkdir(parents=True)
        (self.dir / ".next/server/app-paths-manifest.json").write_text('{"/(public)/san-pham/page": ""}')
        (self.dir / "public").mkdir()
        (self.dir / "live.py").write_text("AGENT_ALIASES = {}\n")
        (self.dir / "map.conf").write_text('map $uri $elc_redir {\n    default "";\n    "/cu" "/moi";\n    "/cu/" "/moi";\n}\n')
        (self.dir / "sources.json").write_text('{"ledger": ["/cu"], "table": ["/cu"]}')

    def serve(self, handle):
        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                handle(self)

            def log_message(self, *args):
                pass

        server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        return f"http://127.0.0.1:{server.server_address[1]}"

    def answer(self, h, status, location=None):
        h.send_response(status)
        if location:
            h.send_header("Location", location)
        h.send_header("Content-Length", "0")
        h.end_headers()

    def run_compare(self, *extra):
        def nginx(h):
            path, _, query = h.path.partition("?")
            if path in self.broken:
                return self.answer(h, 502)
            if path in self.nginx:
                return self.answer(h, 308, f"https://dienmayelc.com.vn{self.nginx[path]}?{query}")
            self.answer(h, 410)

        def next_app(h):
            path, _, query = h.path.partition("?")
            if len(path) > 1 and path.endswith("/"):
                return self.answer(h, 308, f"{path[:-1]}?{query}")
            if path in self.router:
                with self.log.open("a") as log:
                    log.write(json.dumps({"decision": 308, "target": f"{self.router[path]}?{query}"}, separators=(",", ":")) + "\n")
            self.answer(h, 404)

        def stream(h):
            body = 'event: table\ndata: {"version":"v1","redirects":[{"from":"/cu","to":"/moi"}]}\n\n'.encode()
            h.send_response(200)
            h.end_headers()
            h.wfile.write(body)

        argv = ["--nginx", self.serve(nginx), "--next", self.serve(next_app), "--stream", self.serve(stream),
                "--log", str(self.log), "--map", str(self.dir / "map.conf"), "--build", str(self.dir),
                "--live", str(self.dir / "live.py"), "--sources", str(self.dir / "sources.json"),
                "--settle", "0.2", *extra]
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = c.main(argv)
        return code, out.getvalue()

    def test_exits_0_when_every_difference_is_approved(self):
        self.router["/cu.md"] = "/moi.md"
        code, out = self.run_compare("--approved", "markdown_twin")
        self.assertEqual(code, 0, out)
        self.assertIn("markdown_twin", out)
        self.assertIn("v1", out)

    def test_a_wrong_markdown_target_is_not_approved(self):
        self.router["/cu.md"] = "/trang-sai"
        code, out = self.run_compare("--approved", "markdown_twin")
        self.assertEqual(code, 1, out)
        self.assertRegex(out, r"unexplained\s+md\s+/cu\b")

    def test_leaves_no_bytecode_next_to_live_py(self):
        self.run_compare()
        self.assertFalse((self.dir / "__pycache__").exists())

    def test_exits_1_on_an_unexplained_difference(self):
        self.router["/cu"] = "/sai"
        code, out = self.run_compare()
        self.assertEqual(code, 1, out)
        self.assertRegex(out, r"unexplained\s+stored\s+/cu\b")

    def test_stops_when_the_router_logs_nothing(self):
        self.router = {}
        code, out = self.run_compare()
        self.assertEqual(code, 2, out)
        self.assertIn("router logs nothing", out)
        self.assertNotIn("unexplained", out)

    def test_reports_a_measuring_error_apart(self):
        self.broken = {"/cu.md"}
        code, out = self.run_compare()
        self.assertEqual(code, 2, out)
        self.assertRegex(out, r"error\s+md\s+/cu\b")

    def test_does_not_call_a_cut_log_a_difference(self):
        self.log.write_text("x" * 10000)
        real = c.read_log
        def cut(path, offset):
            Path(path).write_text("")
            return real(path, offset)
        c.read_log = cut
        self.addCleanup(setattr, c, "read_log", real)
        code, out = self.run_compare()
        self.assertEqual(code, 2, out)
        self.assertIn("log", out)

    def test_map_keys_are_sources(self):
        text = 'map $uri $elc_redir {\n    default "";\n    "/a" "/b";\n    "/a/" "/b";\n    "/q\\"x" "/b";\n}\n'
        self.assertEqual(c.map_sources(text), {"/a", '/q"x'})


if __name__ == "__main__":
    unittest.main()
