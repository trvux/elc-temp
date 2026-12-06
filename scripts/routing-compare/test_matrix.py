import unicodedata, contextlib, io, json, sys, tempfile, threading, unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote, unquote

sys.path.insert(0, str(Path(__file__).resolve().parent))
import matrix as m

TABLE = m.Table(
    redirects={"/cu": "/moi", "/tin-tuc/cũ": "/tin-tuc/mới", "/about": "/gioi-thieu", "/contact": "/lien-he",
               "/privacy": "/chinh-sach"},
    live={"/", "/san-pham/a", "/tin-tuc/b", "/gioi-thieu", "/moi", "/tin-tuc/mới", "/lien-he", "/chinh-sach"},
    gone={"/san-pham/het", "/tin-tuc/mất"},
)
STATIC = ["/dich-vu", "/san-pham/[slug]", "/logo.png", "/robots.txt"]


def cases(stage="after", table=TABLE, static=STATIC, markdown=True):
    return m.build_cases(table, static, stage, markdown=markdown, special=m.DEFAULT_SPECIAL)


def find(cs, group, path=None):
    return [c for c in cs if c.group == group and (path is None or c.path == path)]


class Expect(unittest.TestCase):
    def test_redirect_is_308_to_target_from_the_table(self):
        c = find(cases(), "redirect", "/cu")[0]
        self.assertEqual(c.expect["nginx"].status, 308)
        self.assertEqual(c.expect["next"].location, "/moi")
        self.assertEqual(c.expect["next"].cache, "public300")

    def test_nginx_stage_lets_nginx_decide_and_does_not_judge_next(self):
        c = find(cases("nginx"), "redirect", "/cu")[0]
        self.assertEqual(c.expect["nginx"].status, 308)
        self.assertIsNone(c.expect["next"])

    def test_dead_url_is_410_before_and_404_after(self):
        before = find(cases("nginx"), "no_row")[0]
        enforce = find(cases("enforce"), "no_row")[0]
        after = find(cases("after"), "no_row")[0]
        self.assertEqual(before.expect["nginx"].status, 410)
        self.assertEqual((enforce.expect["nginx"].status, enforce.expect["next"].status), (410, 404))
        self.assertEqual((after.expect["nginx"].status, after.expect["next"].status), (404, 404))
        self.assertEqual(after.expect["next"].cache, "short")

    def test_uppercase_follows_the_same_stages(self):
        self.assertEqual(find(cases("nginx"), "uppercase")[0].expect["nginx"].status, 410)
        self.assertEqual(find(cases("after"), "uppercase")[0].expect["nginx"].status, 404)

    def test_markdown_on_a_dead_url_is_404_through_nginx_at_enforce_only(self):
        self.assertEqual(find(cases("nginx"), "md_gone")[0].expect["nginx"].status, 410)
        enforce = find(cases("enforce"), "md_gone")[0]
        self.assertEqual((enforce.expect["nginx"].status, enforce.expect["next"].status), (404, 410))
        self.assertEqual(find(cases("after"), "md_gone")[0].expect["nginx"].status, 410)

    def test_markdown_group_can_be_switched_off(self):
        groups = {c.group for c in cases(markdown=False)}
        self.assertNotIn("md_gone", groups)
        self.assertNotIn("md_live", groups)

    def test_gone_is_410_no_store(self):
        c = find(cases("enforce"), "gone", "/san-pham/het")[0]
        self.assertEqual(c.expect["next"].status, 410)
        self.assertEqual(c.expect["next"].cache, "no-store")

    def test_trailing_slash_is_301_in_nginx_and_308_in_next(self):
        c = find(cases(), "slash")[0]
        self.assertEqual((c.expect["nginx"].status, c.expect["next"].status), (301, 308))
        self.assertEqual(c.expect["nginx"].location, c.path.rstrip("/"))

    def test_query_is_kept_on_a_redirect(self):
        c = find(cases(), "query")[0]
        self.assertTrue(c.path.endswith("?k=1"))
        self.assertTrue(c.expect["next"].location.endswith("?k=1"))


class Sources(unittest.TestCase):
    def test_every_urls_comes_from_the_table_or_the_static_list(self):
        other = m.Table(redirects={"/khac": "/dich"}, live={"/muc/x", "/dich"}, gone={"/muc/y"})
        paths = {c.path for c in cases(table=other, static=["/trang-tinh"])}
        self.assertTrue({"/khac", "/muc/x", "/muc/y", "/trang-tinh"} <= paths)
        self.assertFalse(paths & {"/cu", "/san-pham/a", "/gioi-thieu"} - {"/gioi-thieu"})

    def test_each_prefix_is_sampled(self):
        live = {c.path for c in find(cases(), "live")}
        self.assertTrue({"/san-pham/a", "/tin-tuc/b"} <= live)

    def test_parametrised_static_routes_are_not_requested(self):
        self.assertFalse([c for c in cases() if "[" in c.path])
        self.assertTrue(find(cases(), "static", "/dich-vu"))

    def test_images_come_from_the_static_list(self):
        self.assertTrue(find(cases(), "image", "/logo.png"))

    def test_vietnamese_paths_are_asked_percent_encoded(self):
        vi = find(cases(), "vi")
        self.assertTrue(vi)
        self.assertTrue(all(c.path.isascii() for c in vi))
        self.assertIn(quote("/tin-tuc/cũ"), {c.path for c in vi})

    def test_aliases_expect_the_table_target_and_flag_a_missing_row(self):
        got = {c.path: c.expect["nginx"].location for c in find(cases(), "alias")}
        self.assertEqual(got, {"/about": "/gioi-thieu", "/contact": "/lien-he", "/privacy": "/chinh-sach"})
        thin = m.Table(redirects={}, live=set(), gone=set())
        missing = find(cases(table=thin), "alias", "/about")[0]
        self.assertNotEqual(missing.expect["nginx"].location, "/gioi-thieu")

    def test_special_paths_are_covered(self):
        paths = {c.path for c in find(cases(), "special")}
        for want in ("/robots.txt", "/sitemap.xml", "/llms.txt", "/llms-full.txt"):
            self.assertIn(want, paths)
        self.assertTrue(any(p.startswith("/.well-known/") for p in paths))


class Masked(unittest.TestCase):
    def test_root_in_live_does_not_make_slash_or_md_rows_for_root(self):
        cs = cases(table=m.Table({}, {"/", "/trang"}, set()), static=[])
        self.assertEqual(find(cs, "slash")[0].path, "/trang/")
        self.assertEqual(find(cs, "md_live")[0].path, "/trang.md")
        self.assertFalse([c for c in cs if c.path in ("//", "/.md")])

    def test_only_root_in_live_makes_no_slash_row(self):
        cs = cases(table=m.Table({}, {"/"}, set()), static=[])
        self.assertFalse(find(cs, "slash") or find(cs, "md_live"))

    def test_a_key_hidden_by_a_static_route_is_left_out_and_named(self):
        t = m.Table({"/dich-vu": "/moi", "/x": "/moi"}, {"/moi"}, {"/kt/1/ct"})
        paths = {c.path for c in cases(table=t, static=["/dich-vu", "/kt/[id]/ct"]) if c.group in ("redirect", "gone")}
        self.assertNotIn("/dich-vu", paths)
        self.assertNotIn("/kt/1/ct", paths)  # a pattern of the build hides it too
        self.assertIn("/x", paths)
        self.assertIn("/dich-vu", m.masked(t, ["/dich-vu"]))

    def test_a_key_in_two_lists_is_left_out(self):
        t = m.Table({"/hai": "/moi"}, {"/hai", "/moi"}, set())
        self.assertNotIn("/hai", {c.path for c in cases(table=t, static=[])})
        self.assertIn("hai", " ".join(m.masked(t, [])))

    def test_redirect_to_a_dead_target_is_named_not_expected_as_308(self):
        t = m.Table({"/cu": "/khong-co", "/ngoai": "https://x.vn/p", "/ok": "/moi?x=1"}, {"/moi"}, set())
        self.assertIn("đích", m.masked(t, [])["/cu"])
        paths = {c.path for c in cases(table=t, static=[]) if c.group == "redirect"}
        self.assertEqual(paths, {"/ngoai", "/ok"})

    def test_static_rows_are_limited_and_skippable_and_take_any_2xx_3xx(self):
        many = [f"/t{i}" for i in range(50)] + ["/dang-nhap", "/dang-nhap/x"]
        cs = m.build_cases(TABLE, many, "after", static_limit=5, static_skip=("/dang-nhap",))
        rows = find(cs, "static")
        self.assertEqual(len(rows), 5)
        self.assertFalse([c for c in cs if c.path.startswith("/dang-nhap")])
        self.assertEqual(rows[0].expect["next"].status, m.ANY)
        self.assertEqual(m.judge(m.Expect(m.ANY), m.Answer(307, "/login", None), True), "")
        self.assertIn("2xx/3xx", m.judge(m.Expect(m.ANY), m.Answer(404, None, None), True))


class Thin(unittest.TestCase):
    def warns(self, table, static):
        return m.thin(table, static, m.build_cases(table, static, "after"), True)

    def test_full_table_is_not_thin(self):
        self.assertEqual(self.warns(TABLE, STATIC), [])

    def test_missing_groups_are_named(self):
        t = m.Table(TABLE.redirects, TABLE.live, set())
        self.assertTrue(any("gone" in w for w in self.warns(t, STATIC)))
        t = m.Table({}, TABLE.live, TABLE.gone)
        self.assertTrue(any("redirect" in w for w in self.warns(t, STATIC)))

    def test_more_than_half_masked_is_thin(self):
        t = m.Table({"/a": "/nowhere", "/b": "/nowhere", "/c": "/nowhere"}, {"/moi"}, {"/g"})
        self.assertTrue(any("che" in w or "mask" in w for w in self.warns(t, [])))

    def test_unreadable_static_list_is_thin(self):
        self.assertTrue(any("static" in w for w in m.thin(TABLE, [], m.build_cases(TABLE, [], "after"), False)))


class Keys(unittest.TestCase):
    def test_key_decodes_percent_and_normalises_like_routekey(self):
        self.assertEqual(m.key_of("/s%E1%BA%A3n/"), "/sản")
        self.assertEqual(m.key_of("/a%2Fb"), "/a%2Fb")
        self.assertEqual(m.key_of("/lo%CC%A3i"), unicodedata.normalize("NFC", "/lo\u0323i"))

    def test_encoded_target_is_found_in_live(self):
        t = m.Table({"/a": "/s%E1%BA%A3n"}, {"/sản"}, set())
        self.assertNotIn("/a", m.masked(t, []))

    def test_query_goes_before_the_hash(self):
        self.assertEqual(m.with_query("/p#x", "k=1"), "/p?k=1#x")
        self.assertEqual(m.with_query("/p?a=1#x", "k=1"), "/p?a=1&k=1#x")

    def test_alias_that_is_live_or_gone_says_so(self):
        t = m.Table({}, {"/about", "/moi"}, {"/contact"})
        got = {c.path: c.expect["nginx"].location for c in find(cases(table=t), "alias")}
        self.assertIn("live", got["/about"])
        self.assertIn("gone", got["/contact"])
        self.assertIn("không có dòng", got["/privacy"])


class Compare(unittest.TestCase):
    def test_location_is_compared_as_the_site_would(self):
        self.assertTrue(m.same_location("https://dienmayelc.com.vn/tin-tuc/m%E1%BB%9Bi?a=1", "/tin-tuc/mới?a=1"))
        self.assertFalse(m.same_location("/x", "/y"))
        self.assertFalse(m.same_location(None, "/y"))

    def test_cache_rules(self):
        self.assertTrue(m.cache_ok("public300", "public, max-age=300"))
        self.assertFalse(m.cache_ok("public300", "max-age=300"))
        self.assertTrue(m.cache_ok("no-store", "no-store"))
        self.assertFalse(m.cache_ok("no-store", None))
        self.assertTrue(m.cache_ok("short", None))
        self.assertTrue(m.cache_ok("short", "no-store"))
        self.assertFalse(m.cache_ok("short", "public, max-age=14400"))
        self.assertFalse(m.cache_ok("short", "public, s-maxage=3600"))

    def test_cache_is_not_judged_before_enforce_or_on_nginx_before_after(self):
        self.assertFalse(m.checks_cache("nginx", "next"))
        self.assertFalse(m.checks_cache("enforce", "nginx"))
        self.assertTrue(m.checks_cache("enforce", "next"))
        self.assertTrue(m.checks_cache("after", "nginx"))

    def test_judge_reports_status_location_and_cache(self):
        e = m.Expect(308, "/moi", "public300")
        self.assertEqual(m.judge(e, m.Answer(308, "/moi", "public, max-age=300"), True), "")
        self.assertIn("308", m.judge(e, m.Answer(200, None, None), True))
        self.assertIn("Location", m.judge(e, m.Answer(308, "/sai", "public, max-age=300"), True))
        self.assertIn("Cache-Control", m.judge(e, m.Answer(308, "/moi", None), True))
        self.assertEqual(m.judge(e, m.Answer(308, "/moi", None), False), "")


def fake(role, stage):
    """A server that answers as the real one should: an independent model of the three stages."""
    nginx = role == "nginx"
    table = TABLE

    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def do_GET(self):
            raw = self.path
            path, _, query = raw.partition("?")
            q = "?" + query if query else ""
            key = unquote(path)
            md = "text/markdown" in self.headers.get("Accept", "")
            if key != "/" and key.endswith("/"):
                return self.send(301 if nginx else 308, {"Location": key.rstrip("/") + q})
            if key in table.redirects and (nginx or stage != "nginx"):
                return self.send(308, {"Location": quote(table.redirects[key]) + q, "Cache-Control": "public, max-age=300"})
            if key in table.gone and (nginx or stage != "nginx"):
                return self.send(404 if nginx and stage == "enforce" and md else 410, {"Cache-Control": "no-store"})
            if key.endswith(".md"):
                key = key[:-3]
            if key in table.live or key in ("/", "/dich-vu", "/gioi-thieu", "/logo.png", "/robots.txt", "/sitemap.xml",
                                            "/llms.txt", "/llms-full.txt", "/.well-known/security.txt"):
                return self.send(200, {})
            if nginx and stage != "after":
                return self.send(410, {})
            self.send(404, {"Cache-Control": "no-store"})

        def send(self, status, headers):
            self.send_response(status)
            for k, v in headers.items():
                self.send_header(k, v)
            self.send_header("Content-Length", "0")
            self.end_headers()

    return H


class Run(unittest.TestCase):
    def setUp(self):
        self.servers = []
        self.dir = Path(tempfile.mkdtemp())
        (self.dir / "static-routes.txt").write_text("\n".join(STATIC) + "\n")

    def tearDown(self):
        for s in self.servers:
            s.shutdown()

    def serve(self, handler):
        s = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        threading.Thread(target=s.serve_forever, daemon=True).start()
        self.servers.append(s)
        return f"http://127.0.0.1:{s.server_address[1]}"

    def stream(self, h):
        body = ("event: table\ndata: " + json.dumps({
            "version": "v1",
            "redirects": [{"from": k, "to": v} for k, v in TABLE.redirects.items()],
            "live": sorted(TABLE.live), "gone": sorted(TABLE.gone)}) + "\n\n").encode()
        h.send_response(200)
        h.end_headers()
        h.wfile.write(body)

    def run_main(self, stage, nginx=None, next_app=None, stream=None, extra=()):
        class S(BaseHTTPRequestHandler):
            def log_message(self, *a):
                pass
            do_GET = lambda h: (stream or self.stream)(h)
        argv = ["--stage", stage, "--nginx", self.serve(nginx or fake("nginx", stage)),
                "--next", self.serve(next_app or fake("next", stage)), "--stream", self.serve(S),
                "--static-routes", str(self.dir / "static-routes.txt"), *extra]
        out = io.StringIO()
        with contextlib.redirect_stdout(out):
            code = m.main(argv)
        return code, out.getvalue()

    def test_every_stage_matches_a_server_that_behaves(self):
        for stage in ("nginx", "enforce", "after"):
            with self.subTest(stage=stage):
                code, out = self.run_main(stage)
                self.assertEqual(code, 0, out)
                self.assertIn("KHỚP", out)
                self.assertNotIn("| LỆCH", out)
                self.assertIn("0 LỆCH /", out)

    def test_lines_show_url_expected_and_actual(self):
        _, out = self.run_main("after")
        line = next(l for l in out.splitlines() if "/cu" in l and "next" in l)
        self.assertIn("308", line)
        self.assertIn("/moi", line)

    def test_a_wrong_answer_is_a_mismatch_and_exit_1(self):
        class Wrong(fake("next", "after")):
            def do_GET(self):
                if self.path.startswith("/san-pham/het"):
                    return self.send(200, {})
                super().do_GET()
        code, out = self.run_main("after", next_app=Wrong)
        self.assertEqual(code, 1)
        self.assertIn("| LỆCH", out)

    def test_empty_table_flags_the_missing_alias_rows_and_nothing_else(self):
        def empty(h):
            h.send_response(200)
            h.end_headers()
            h.wfile.write(b'event: table\ndata: {"version":"v1","redirects":[],"live":[],"gone":[]}\n\n')
        (self.dir / "static-routes.txt").unlink()
        code, out = self.run_main("after", stream=empty, extra=["--allow-thin"])
        lines = [l for l in out.splitlines() if "| LỆCH" in l]
        self.assertEqual(code, 1)
        self.assertTrue(lines and all(l.startswith("alias") for l in lines), out)

    def test_no_rows_at_all_is_exit_0(self):
        original = m.build_cases
        m.build_cases = lambda *a, **k: []
        try:
            code, out = self.run_main("after")
        finally:
            m.build_cases = original
        self.assertEqual(code, 3)  # nothing was asked: a thin matrix is not a pass
        self.assertIn("WARN", out)
        m.build_cases = lambda *a, **k: []
        try:
            code, out = self.run_main("after", extra=["--allow-thin"])
        finally:
            m.build_cases = original
        self.assertEqual(code, 0)
        self.assertIn("0 LỆCH / 0", out)

    def test_other_events_are_not_the_table(self):
        def other(h):
            h.send_response(200)
            h.end_headers()
            h.wfile.write(b'event: ping\ndata: {"version":"v1","redirects":[],"live":[],"gone":[]}\n\n')
        code, _ = self.run_main("after", stream=other)
        self.assertEqual(code, 2)

    def test_bad_special_and_bad_limits_exit_without_traceback(self):
        for extra in (["--special", "robots.txt"], ["--special", "/x=abc"], ["--per-group", "9999"], ["--workers", "0"]):
            with self.subTest(extra=extra), contextlib.redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as e:
                m.main(["--stage", "after", *extra])
            self.assertEqual(e.exception.code, 2)

    def test_stage_mismatch_is_caught(self):
        code, out = self.run_main("after", nginx=fake("nginx", "nginx"))
        self.assertEqual(code, 1)

    def test_unreadable_table_is_exit_2(self):
        def broken(h):
            h.send_response(500)
            h.end_headers()
        code, _ = self.run_main("after", stream=broken)
        self.assertEqual(code, 2)

    def test_markdown_can_be_switched_off(self):
        _, out = self.run_main("after", extra=["--no-markdown"])
        self.assertNotIn("md_", out)

    def test_help_names_the_stage_differences(self):
        out = io.StringIO()
        with contextlib.redirect_stdout(out), self.assertRaises(SystemExit):
            m.main(["-h"])
        text = out.getvalue()
        for word in ("nginx", "enforce", "after", "410", "404"):
            self.assertIn(word, text)


if __name__ == "__main__":
    unittest.main()
