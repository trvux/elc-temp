import contextlib, io, json, sys, tempfile, threading, time, unicodedata, unittest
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

    def test_next_squeezes_repeated_slashes_before_the_router_sees_the_path(self):
        self.assertEqual(judged("//wp-includes/l10n/", NONE, nxt=(308, "/wp-includes/l10n/")), "double_slash")
        self.assertEqual(judged("//2018/x.xml", NONE, nxt=(308, "/2018/x.xml")), "double_slash")
        self.assertEqual(judged("/a/b.jpg%20w,%20https://x.vn/c.jpg", NONE, nxt=(308, "/a/b.jpg%20w,%20https:/x.vn/c.jpg")), "double_slash")
        # nginx drops the trailing slash first (301 //x), Next squeezes first (308 /x/): one place, two spellings
        self.assertEqual(judged("//blog/", (308, "/blog"), nxt=(308, "/blog/")), "double_slash")
        self.assertEqual(judged("//wordpress/", (308, "/wordpress"), nxt=(308, "/wordpress/")), "double_slash")
        # but two different places stay unexplained
        self.assertEqual(judged("//blog/", (308, "/blog"), nxt=(308, "/khac/")), "unexplained")
        self.assertEqual(judged("//blog/", (308, "/khac"), nxt=(308, "/blog/")), "unexplained")
        self.assertEqual(judged("//blog/", (308, "/blog"), R("308", "/khac"), nxt=(308, "/blog/")), "unexplained")
        for router in (R("target-not-found", "/blog"), R("404"), R("410")):
            self.assertEqual(judged("//blog/", (308, "/blog"), router, nxt=(308, "/blog/")), "unexplained", router.kind)
        self.assertEqual(judged("//blog/", (308, "https://x.vn/blog"), nxt=(308, "/blog/")), "unexplained")
        self.assertEqual(judged("//blog/?a=1", (308, "/blog?a=1"), nxt=(308, "/blog/?a=1")), "double_slash")
        self.assertEqual(judged("//blog/?a=1", (308, "/blog"), nxt=(308, "/blog/?a=1")), "unexplained")
        # only paths that start with //; a // further in is another shape
        self.assertEqual(judged("/a//b/", (308, "/a/b"), nxt=(308, "/a/b/")), "unexplained")
        # a double slash that Next does not redirect is nothing special
        self.assertEqual(judged("//la", NONE, nxt=(404, None)), "no_row")

    def test_code_routes_win_over_the_old_allowlist(self):
        self.assertEqual(judged("/file.svg", NONE, nxt=OK200), "static_route")
        self.assertEqual(judged("/san-pham/", NONE, nxt=OK200), "slash_variant")
        self.assertEqual(judged("/robots.txt/", NONE, nxt=OK200), "slash_variant")
        self.assertEqual(judged("/agent-md/gone", NONE, nxt=OK200), "agent_md_external")

    def test_nginx_rejects_a_bad_request_before_the_router_matters(self):
        self.assertEqual(judged("/%00api/%00.env", (400, None), R("404"), nxt=(404, None)), "nginx_only")
        self.assertEqual(judged("/../etc/passwd", (400, None), nxt=(404, None)), "nginx_only")
        self.assertEqual(judged("/%00.env.live", (400, None), nxt=(500, None)), "server_error")

    def test_a_router_404_beats_a_next_500_when_nginx_refused_first(self):
        self.assertEqual(judged("/%00php_info.php", (400, None), R("404"), nxt=(500, None)), "nginx_only")

    def test_the_markdown_twin_of_an_alias_is_the_alias_twin(self):
        self.assertEqual(judged("/about.md", (308, "/gioi-thieu.md"), nxt=(404, None)), "alias_not_in_ledger")

    def test_next_gates_every_path_that_starts_with_admin(self):
        for path in ("/admin-sdk.json", "/admin.php%20", "/adminfuns.php7", "/administrator/manifests/files/joomla.xml"):
            self.assertEqual(judged(path, NONE, nxt=(307, "/login")), "admin_prefix", path)
        self.assertEqual(judged("/adminx", NONE, nxt=(404, None)), "no_row")

    def test_a_draft_page_that_next_renders_stays_unexplained(self):
        self.assertEqual(judged("/nhap", NONE, nxt=OK200), "unexplained")

    def test_errors(self):
        self.assertEqual(judged("/la", (500, None), nxt=(500, None)), "server_error")
        self.assertEqual(judged("/la", (503, None), nxt=(503, None)), "server_error")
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


class Tail(unittest.TestCase):
    def test_loses_no_line_and_waits_for_the_end_of_a_half_written_one(self):
        with tempfile.TemporaryDirectory() as tmp:
            log = Path(tmp) / "out.log"
            log.write_text("old\n")
            tail = c.LogTail(str(log))
            with log.open("a") as out:
                out.write("a\nb")
            self.assertEqual(tail.read(), ["a"])
            with log.open("a") as out:
                out.write("\nc\n")
            self.assertEqual(tail.read(), ["b", "c"])
            self.assertEqual(tail.read(), [])

    def test_a_file_that_shrinks_was_cut(self):
        with tempfile.TemporaryDirectory() as tmp:
            log = Path(tmp) / "out.log"
            log.write_text("x" * 100 + "\n")
            tail = c.LogTail(str(log))
            log.write_text("")
            with self.assertRaises(c.MeasureError):
                tail.read()


class RouteKey(unittest.TestCase):
    """The same key as shared/lib/routing/table.ts gives (its tests are the model)."""

    def test_every_spelling_of_a_path_is_one_key(self):
        for path in ("/%C3%A1", "/%c3%a1", "/\u00e1", "/a\u0301", "/%C3%A1/", "/a%CC%81//"):
            self.assertEqual(c.route_key(path), "/\u00e1", path)

    def test_an_encoded_slash_stays(self):
        self.assertEqual(c.route_key("/a%2fb"), "/a%2Fb")
        self.assertNotEqual(c.route_key("/a%2fb"), c.route_key("/a/b"))

    def test_a_broken_escape_is_kept_and_the_good_ones_around_it_are_decoded(self):
        self.assertEqual(c.route_key("/%zz"), "/%zz")
        self.assertEqual(c.route_key("/%C3%A1%zz"), "/\u00e1%zz")
        self.assertEqual(c.route_key("/%FF%C3%A1"), "/%FF\u00e1")
        self.assertEqual(c.route_key("/%E0%A4%A"), "/%E0%A4%A")

    def test_root_and_trailing_slashes(self):
        self.assertEqual(c.route_key("/"), "/")
        self.assertEqual(c.route_key("/a//"), "/a")


class Upper(unittest.TestCase):
    def test_bytes_that_are_not_text_are_not_capitals(self):
        for path in ("/%C3", "/x%FFa", "/%C3%A0"):
            self.assertFalse(c.has_upper(path), path)
        for path in ("/A", "/%41", "/san-pham/xA"):
            self.assertTrue(c.has_upper(path), path)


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


class Sweep(unittest.TestCase):
    """`compare.py sweep` against stand-ins for nginx, Next, elc-go, the pm2 logs and the nginx access log."""

    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dir = Path(tmp.name)
        self.logs = [self.dir / "out.log", self.dir / "out-1.log"]
        for log in self.logs:
            log.write_text("old line\n")
        # path -> (status, Location) as nginx answers it; anything else is 410
        self.nginx = {"/cu": (308, "/moi"), "/song": (200, None)}
        # path -> (status, router decision kind or None, router target) as Next answers it
        self.next = {"/cu": (404, "308", "/moi"), "/song": (200, None, None), "/wp-login.php": (404, "404", None)}
        self.refuse = set()
        self.hangup = set()
        self.delay = {}
        self.asked = {"nginx": [], "next": []}
        (self.dir / ".next/server").mkdir(parents=True)
        (self.dir / ".next/server/app-paths-manifest.json").write_text('{"/(public)/san-pham/page": ""}')
        (self.dir / "public").mkdir()
        (self.dir / "live.py").write_text("AGENT_ALIASES = {}\n")
        (self.dir / "ledger.json").write_text(json.dumps({"/song": ["live", False], "/cu": ["redirect", False]}))
        self.inventory = ["/cu", "/song", "/la"]
        self.days = ("20/Nov/2026", "06/Dec/2026")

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

    def run_sweep(self, *extra, access=None):
        def nginx(h):
            path, _, query = h.path.partition("?")
            self.asked["nginx"].append((path, h.headers.get("Accept")))
            if path in self.refuse:
                return self.answer(h, 502)
            if path in self.hangup:
                h.close_connection = True
                return h.connection.close()
            status, location = self.nginx.get(path, (410, None))
            self.answer(h, status, location and f"https://dienmayelc.com.vn{location}?{query}")

        def next_app(h):
            path, _, query = h.path.partition("?")
            self.asked["next"].append((path, h.headers.get("Accept")))
            time.sleep(self.delay.get(path, 0))
            status, kind, target = self.next.get(path, (404, None, None))
            if kind:
                mark = query.split("elc_cmp=")[-1]
                entry = {"decision": int(kind), "path": path, "mark": mark}
                if kind == "308":
                    entry["target"] = f"{target}?{query}"
                line = json.dumps(entry, separators=(",", ":")) + "\n"
                log = self.logs[sum(map(ord, path)) % len(self.logs)]
                with log.open("a") as out:
                    out.write(line)
            self.answer(h, status)

        def stream(h):
            body = 'event: table\ndata: {"version":"v1","redirects":[{"from":"/cu","to":"/moi"}]}\n\n'.encode()
            h.send_response(200)
            h.end_headers()
            h.wfile.write(body)

        (self.dir / "urls.csv").write_text("url,db_status\n" + "".join(f"{u},live\n" for u in self.inventory))
        lines = [f'1.2.3.4 - - [{day}:10:00:00 +0700] "GET /song HTTP/2.0" 200 5 "-" "Mozilla/5.0"' for day in self.days]
        (self.dir / "access.log").write_text("\n".join(access or lines) + "\n")
        argv = ["sweep", "--nginx", self.serve(nginx), "--next", self.serve(next_app), "--stream", self.serve(stream),
                "--router-logs", str(self.dir / "out*.log"), "--access-logs", str(self.dir / "access.log"),
                "--inventory", str(self.dir / "urls.csv"), "--ledger-json", str(self.dir / "ledger.json"),
                "--build", str(self.dir), "--live", str(self.dir / "live.py"), "--settle", "0.2", "--pause", "0", *extra]
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = c.main(argv)
        return code, out.getvalue()

    def test_exits_0_when_every_difference_is_approved(self):
        code, out = self.run_sweep("--approved", "no_row")
        self.assertEqual(code, 0, out)
        self.assertRegex(out, r"no_row\s+2\s+approved")
        self.assertIn("2026-11-20", out)

    def test_a_difference_that_is_not_approved_exits_1(self):
        code, out = self.run_sweep()
        self.assertEqual(code, 1, out)
        self.assertRegex(out, r"no_row\s+2\s+NOT APPROVED")

    def test_exits_1_on_live_broken_even_if_its_name_is_approved(self):
        self.next["/song"] = (200, "410", None)
        code, out = self.run_sweep("--approved", "no_row,live_broken")
        self.assertEqual(code, 1, out)
        self.assertIn("live_broken", out)

    def test_stops_when_a_control_request_leaves_no_log_line(self):
        del self.next["/wp-login.php"]
        code, out = self.run_sweep("--approved", "no_row")
        self.assertEqual(code, 2, out)
        self.assertIn("control", out)

    def test_stops_when_the_router_logs_nothing(self):
        self.next = {}
        code, out = self.run_sweep("--approved", "no_row")
        self.assertEqual(code, 2, out)
        self.assertNotIn("no_row", out)

    def test_fails_when_a_log_is_rotated_mid_run(self):
        real = c.read_chunk
        def cut(path, offset):
            Path(path).write_text("")
            return real(path, offset)
        c.read_chunk = cut
        self.addCleanup(setattr, c, "read_chunk", real)
        for log in self.logs:
            log.write_text("x" * 10000)
        code, out = self.run_sweep("--approved", "no_row")
        self.assertEqual(code, 2, out)
        self.assertIn("rotated", out)

    def test_reads_every_router_log_file(self):
        paths = ["/mat", "/hai", "/ba", "/bon"]
        self.inventory = ["/cu", "/song"] + paths
        for path in paths:
            self.next[path] = (404, "410", None)
        self.assertEqual({sum(map(ord, p)) % 2 for p in paths}, {0, 1})
        # nothing is approved: a 410 that was logged in the other file would show up as no_row
        code, out = self.run_sweep()
        self.assertEqual(code, 0, out)

    def test_ignores_a_real_visitor_line_without_the_mark(self):
        for log in self.logs:
            with log.open("a") as out:
                out.write(json.dumps({"decision": 410, "path": "/la"}) + "\n")
        code, out = self.run_sweep("--approved", "no_row")
        self.assertEqual(code, 0, out)

    def test_asks_both_accepts_for_every_path(self):
        self.run_sweep("--approved", "no_row")
        for who in ("nginx", "next"):
            for path in ("/cu", "/song", "/la"):
                accepts = {a for p, a in self.asked[who] if p == path}
                self.assertEqual(accepts, {"*/*", "text/markdown"}, (who, path))

    def test_limit_stops_after_n_paths(self):
        self.inventory = [f"/p{i}" for i in range(6)]
        code, out = self.run_sweep("--approved", "no_row", "--limit", "2")
        self.assertIn("4 answers", out)

    def test_a_path_with_non_ascii_characters_does_not_kill_the_run(self):
        self.inventory.append("/m\u00e1y")
        code, out = self.run_sweep("--approved", "no_row")
        self.assertEqual(code, 0, out)
        self.assertIn("/m%C3%A1y", {p for p, _ in self.asked["nginx"]})

    def test_a_5xx_is_a_result_not_an_abort(self):
        self.inventory.append("/hong")
        self.next["/hong"] = (500, None, None)
        code, out = self.run_sweep("--approved", "no_row")
        self.assertEqual(code, 1, out)
        self.assertRegex(out, r"server_error\s+2\s+NOT APPROVED")
        code, out = self.run_sweep("--approved", "no_row,server_error")
        self.assertEqual(code, 0, out)

    def test_the_breaker_stops_after_n_failures_in_a_row(self):
        self.inventory = [f"/p{i}" for i in range(10)]
        self.refuse = {f"/p{i}" for i in range(10)}
        code, out = self.run_sweep("--approved", "no_row", "--breaker", "3", "--workers", "1")
        self.assertEqual(code, 2, out)
        self.assertIn("breaker", out)
        self.assertLess(len(self.asked["nginx"]), 20)

    def test_a_hang_up_by_nginx_is_a_measuring_error_not_a_reason(self):
        self.inventory.append("/cut")
        self.hangup = {"/cut"}
        code, out = self.run_sweep("--approved", "no_row,nginx_only")
        self.assertIn("could not measure", out)
        self.assertNotIn("nginx_only", out)

    def test_both_failing_is_not_a_match(self):
        self.inventory.append("/boom")
        self.nginx["/boom"] = (200, None)
        self.next["/boom"] = (500, None, None)
        code, out = self.run_sweep("--approved", "no_row,server_error")
        self.assertEqual(code, 1, out)
        self.assertIn("live_not_200", out)

    def test_an_unexpected_error_exits_2_not_1(self):
        (self.dir / "live.py").write_text("import sys\nAGENT_ALIASES = {}\ndef query(sql):\n    sys.exit('db query failed')\n")
        (self.dir / "ledger.json").unlink()
        code, out = self.run_sweep("--approved", "no_row")
        self.assertEqual(code, 2, out)
        self.assertIn("could not measure", out)

    def test_a_path_that_cannot_be_judged_is_reported_and_does_not_kill_the_run(self):
        real = c.judge
        def broken(path, *rest):
            if path == "/la":
                raise ValueError("bad target")
            return real(path, *rest)
        c.judge = broken
        self.addCleanup(setattr, c, "judge", real)
        code, out = self.run_sweep("--approved", "no_row")
        self.assertIn("could not measure", out)
        self.assertIn("/la", out)

    def test_a_slow_next_stops_the_run(self):
        self.inventory = [f"/p{i}" for i in range(4)]
        self.delay = {f"/p{i}": 0.3 for i in range(4)}
        code, out = self.run_sweep("--approved", "no_row", "--slow", "0.1", "--batch", "2", "--workers", "1")
        self.assertEqual(code, 2, out)
        self.assertIn("slow", out)

    def test_pauses_between_batches(self):
        self.inventory = [f"/p{i}" for i in range(4)]
        started = time.monotonic()
        self.run_sweep("--approved", "no_row", "--batch", "2", "--pause", "0.4")
        self.assertGreaterEqual(time.monotonic() - started, 0.8)

    def test_shows_five_examples_of_a_reason_unless_asked_for_all(self):
        self.inventory = [f"/p{i}" for i in range(8)]
        code, out = self.run_sweep("--approved", "no_row")
        self.assertEqual(sum(1 for line in out.splitlines() if line.startswith("no_row ")), 5)
        code, out = self.run_sweep("--approved", "no_row", "--show", "no_row")
        self.assertEqual(sum(1 for line in out.splitlines() if line.startswith("no_row ")), 16)

    def test_exits_2_when_the_nginx_log_is_shorter_than_7_days(self):
        code, out = self.run_sweep("--approved", "no_row", access=['1.2.3.4 - - [06/Dec/2026:10:00:00 +0700] "GET /song HTTP/2.0" 200 5 "-" "x"'])
        self.assertEqual(code, 2, out)
        self.assertIn("days", out)


if __name__ == "__main__":
    unittest.main()
