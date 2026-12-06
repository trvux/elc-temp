import contextlib, datetime as dt, io, json, sys, tempfile, unittest
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parent))
import import_googlebot as g

NOW = dt.datetime(2026, 12, 7, 3, 0, tzinfo=dt.timezone.utc)
GOOGLE = "66.249.66.1"
HUMAN = "203.0.113.9"
CLOUDFLARE = "173.245.48.5"
BOT_UA = "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"


def line(ip, uri, status, day=7, method="GET", agent="Mozilla/5.0", month="Dec"):
    """`day` counts from 07/12 backwards when it is <= 0, so days_of_logs can go before the 1st."""
    date = dt.date(2026, 12, 7) - dt.timedelta(days=7 - day) if month == "Dec" else dt.date(2026, 11, day)
    return f'{ip} - - [{date.strftime("%d/%b/%Y")}:01:05:00 +0700] "{method} {uri} HTTP/1.1" {status} 0 "-" "{agent}"'


def ranges_json(created="2026-12-01T00:00:00.000000", count=120):
    prefixes = [{"ipv4Prefix": f"10.{i}.0.0/16"} for i in range(count - 2)]
    prefixes += [{"ipv4Prefix": "66.249.64.0/19"}, {"ipv6Prefix": "2001:4860:4801::/48"}]
    return json.dumps({"creationTime": created, "prefixes": prefixes})


def days_of_logs(days=14, extra=()):
    """One harmless human request per day for `days` days ending 07/12, plus `extra` lines."""
    lines = [line(HUMAN, "/", 200, day=7 - i) for i in range(days)]
    return lines + list(extra)


def make_env(logs=None, urls=(), content=(), sitemap=("/", "/san-pham/a"), static=("/", "/san-pham"),
             public=("/robots.txt",), ranges=None, now=NOW, statuses=None, tx_rows=None):
    logs = days_of_logs() if logs is None else logs
    cf = {"https://www.cloudflare.com/ips-v4": "173.245.48.0/20\n103.21.244.0/22\n" + "".join(f"198.41.{i}.0/24\n" for i in range(10)),
          "https://www.cloudflare.com/ips-v6": "2400:cb00::/32\n" + "".join(f"2606:4700:{i}::/48\n" for i in range(5))}
    texts = {g.RANGES_URL: ranges or ranges_json(), **cf}

    def fetch_text(url):
        if url not in texts:
            raise OSError("no such url " + url)
        return texts[url]

    locs = "".join(f"<url><loc>https://dienmayelc.com.vn{p}</loc></url>" for p in sitemap)

    class Db:
        def __init__(self):
            self.queries, self.tx = [], FakeTx(tx_rows)

        def query(self, sql):
            self.queries.append(sql)
            if "elc_content_urls" in sql:
                return [[p] for p in content]
            if "from urls" in sql:
                return [[p, s, t] for p, s, t in urls]
            raise AssertionError(sql)

        def transaction(self):
            return self.tx

    def http_get(path):
        if path != "/sitemap.xml":
            return 404, ""
        return 200, f"<urlset>{locs}</urlset>"

    sent = statuses if statuses is not None else {}
    return SimpleNamespace(now=now, log_lines=lambda: iter(logs), fetch_text=fetch_text, db=Db(), http_get=http_get,
                           build_paths=lambda: (set(static), set(public)), http_status=lambda p: sent.get(p, 410))


class FakeTx:
    def __init__(self, rows=None):
        self.rows, self.calls, self.sql = rows, [], []

    def execute(self, sql):
        self.sql.append(sql)
        return [[p] for p in self.rows(sql)] if callable(self.rows) else []

    def commit(self):
        self.calls.append("commit")

    def rollback(self):
        self.calls.append("rollback")


def google_410(*paths, day=7):
    return [line(GOOGLE, p, 410, day=day, agent=BOT_UA) for p in paths]


def run_analysis(extra, **kw):
    env = make_env(logs=days_of_logs(extra=extra), **kw)
    return g.analyze(env), env


class Keys(unittest.TestCase):
    def test_trailing_slash_and_query_are_normalised(self):
        self.assertEqual(g.request_key("/feed/?x=1"), ("/feed", "qs"))
        self.assertEqual(g.request_key("/san-pham/a"), ("/san-pham/a", ""))
        self.assertEqual(g.request_key("/"), ("/", ""))

    def test_percent_decoded_except_slash_and_nfc(self):
        self.assertEqual(g.request_key("/a%2Fb")[0], "/a%2Fb")
        self.assertEqual(g.request_key("/lo%E1%BA%A1i")[0], "/loại")
        self.assertEqual(g.request_key("/loa%CC%A3i")[0], "/loại")

    def test_bad_utf8_stays_as_written(self):
        self.assertEqual(g.request_key("/a%FFb")[0], "/a%FFb")


class LogLines(unittest.TestCase):
    def test_parse(self):
        hit = g.parse_log_line(line(GOOGLE, "/x?y=1", 410, agent=BOT_UA, method="HEAD"))
        self.assertEqual((hit.ip, hit.day, hit.method, hit.uri, hit.status), (GOOGLE, dt.date(2026, 12, 7), "HEAD", "/x?y=1", 410))
        self.assertIn("Googlebot", hit.agent)

    def test_nginx_hex_escape_becomes_percent(self):
        self.assertEqual(g.parse_log_line(line(GOOGLE, r"/a\xE1\xBA\xA1", 410)).uri, "/a%E1%BA%A1")

    def test_garbage_is_skipped(self):
        self.assertIsNone(g.parse_log_line("not a log line"))


class Ranges(unittest.TestCase):
    def test_ok(self):
        nets, created = g.parse_ranges(ranges_json(), NOW)
        self.assertGreaterEqual(len(nets), 100)

    def test_older_than_30_days_stops(self):
        with self.assertRaisesRegex(g.Stop, "30"):
            g.parse_ranges(ranges_json(created="2026-10-01T00:00:00"), NOW)

    def test_too_few_ranges_stops(self):
        with self.assertRaises(g.Stop):
            g.parse_ranges(ranges_json(count=10), NOW)

    def test_download_failure_stops(self):
        env = make_env()
        env.fetch_text = lambda url: (_ for _ in ()).throw(OSError("down"))
        with self.assertRaisesRegex(g.Stop, "Google"):
            g.analyze(env)


class Preconditions(unittest.TestCase):
    def test_log_covering_12_days_stops(self):
        env = make_env(logs=days_of_logs(days=12))
        with self.assertRaisesRegex(g.Stop, "13"):
            g.analyze(env)

    def test_13_days_passes(self):
        g.analyze(make_env(logs=days_of_logs(days=13)))

    def test_cloudflare_ip_over_1_percent_on_a_day_stops(self):
        logs = days_of_logs() + [line(CLOUDFLARE, "/a", 200, day=7) for _ in range(5)]
        with self.assertRaisesRegex(g.Stop, "Cloudflare"):
            g.analyze(make_env(logs=logs))

    def test_cloudflare_ip_under_1_percent_passes(self):
        logs = days_of_logs() + [line(HUMAN, "/", 200, day=7) for _ in range(200)] + [line(CLOUDFLARE, "/a", 200, day=7)]
        g.analyze(make_env(logs=logs))

    def test_empty_cloudflare_list_stops(self):
        env = make_env()
        fetch = env.fetch_text
        env.fetch_text = lambda url: "" if "cloudflare" in url else fetch(url)
        with self.assertRaisesRegex(g.Stop, "Cloudflare"):
            g.analyze(env)

    def test_short_cloudflare_v6_list_stops(self):
        env = make_env()
        fetch = env.fetch_text
        env.fetch_text = lambda url: "2400:cb00::/32\n" if url.endswith("ips-v6") else fetch(url)
        with self.assertRaisesRegex(g.Stop, "Cloudflare"):
            g.analyze(env)

    def test_stale_log_stops(self):
        logs = [line(HUMAN, "/", 200, day=7 - 25 - i) for i in range(14)]
        with self.assertRaisesRegex(g.Stop, "old"):
            g.analyze(make_env(logs=logs))

    def test_log_ending_yesterday_passes(self):
        logs = [line(HUMAN, "/", 200, day=6 - i) for i in range(14)]
        g.analyze(make_env(logs=logs))

    def test_local_and_own_tool_lines_are_not_in_the_cloudflare_denominator(self):
        # 150 local lines + 150 own-tool lines would hide 3 Cloudflare lines out of ~304 (1%) if they counted
        logs = days_of_logs() + [line("127.0.0.1", "/", 200) for _ in range(150)] \
            + [line(HUMAN, "/", 200, agent="elc-routing-compare") for _ in range(150)] \
            + [line(CLOUDFLARE, "/a", 200) for _ in range(3)]
        with self.assertRaisesRegex(g.Stop, "Cloudflare"):
            g.analyze(make_env(logs=logs))

    def test_sitemap_over_20_files_stops(self):
        env = make_env()
        index = "".join(f"<loc>https://x/sitemap/{i}.xml</loc>" for i in range(30))
        env.http_get = lambda path: (200, index if path == "/sitemap.xml" else "<loc>https://x/a</loc>")
        with self.assertRaisesRegex(g.Stop, "sitemap"):
            g.analyze(env)

    def test_sitemap_index_is_followed(self):
        env = make_env(logs=days_of_logs(extra=google_410("/in-child", "/ok")))
        env.http_get = lambda path: (200, "<loc>https://x/sitemap/p.xml</loc>") if path == "/sitemap.xml" else (
            (200, "<loc>https://x/in-child</loc>") if path == "/sitemap/p.xml" else (404, ""))
        result = g.analyze(env)
        self.assertEqual(sorted(result.accepted), ["/ok"])

    def test_cannot_read_table_stops(self):
        env = make_env()
        env.db.query = lambda sql: (_ for _ in ()).throw(g.DbError("down"))
        with self.assertRaisesRegex(g.Stop, "urls"):
            g.analyze(env)

    def test_cannot_read_sitemap_stops(self):
        env = make_env()
        env.http_get = lambda path: (503, "")
        with self.assertRaisesRegex(g.Stop, "sitemap"):
            g.analyze(env)

    def test_cannot_read_build_stops(self):
        env = make_env()
        env.build_paths = lambda: (_ for _ in ()).throw(OSError("no manifest"))
        with self.assertRaisesRegex(g.Stop, "manifest"):
            g.analyze(env)


class Rules(unittest.TestCase):
    def groups(self, result):
        return {name: set(keys) for name, keys in result.groups.items()}

    def test_plain_gone_path_is_accepted_with_tags(self):
        result, _ = run_analysis(google_410("/hang_sx/daikin", "/cu/feed/?a=1"))
        self.assertEqual(sorted(result.accepted), ["/cu/feed", "/hang_sx/daikin"])
        self.assertEqual(result.accepted["/cu/feed"], "qs")

    def test_only_google_ips_count(self):
        result, _ = run_analysis([line(HUMAN, "/x", 410, agent=BOT_UA)])
        self.assertEqual(result.accepted, {})

    def test_every_google_hit_must_be_410(self):
        extra = google_410("/a", "/b") + [line(GOOGLE, "/b/", 200, agent=BOT_UA), line(GOOGLE, "/c", 404, agent=BOT_UA)]
        result, _ = run_analysis(extra)
        self.assertEqual(sorted(result.accepted), ["/a"])
        self.assertIn("/b", result.groups["410_lan_ma_khac"])
        self.assertIn("/c", result.groups["khong_410"])

    def test_head_counts_and_post_does_not(self):
        extra = [line(GOOGLE, "/h", 410, method="HEAD"), line(GOOGLE, "/p", 410, method="POST")]
        result, _ = run_analysis(extra)
        self.assertEqual(sorted(result.accepted), ["/h"])

    def test_shape_exclusions(self):
        paths = ["/Chu-Hoa", "/doc.md", "/a//b", "/c%20d", "/vi-tri-lạ", "/" + "a" * 201, "/1/2/3/4/5"]
        result, _ = run_analysis(google_410(*paths))
        self.assertEqual(result.accepted, {})
        got = self.groups(result)
        self.assertIn("/Chu-Hoa", got["chu_hoa"])
        self.assertIn("/doc.md", got["md"])
        self.assertTrue(got["hai_slash"])
        self.assertTrue(got["ky_tu_la"] >= {"/c d", "/vi-tri-lạ"})
        self.assertEqual(len(got["dai"]), 1)
        self.assertEqual(got["qua_sau"], {"/1/2/3/4/5"})

    def test_four_segments_ok(self):
        result, _ = run_analysis(google_410("/1/2/3/4"))
        self.assertEqual(sorted(result.accepted), ["/1/2/3/4"])

    def test_scanner_paths_both_router_and_wide(self):
        paths = ["/wp-content/uploads/a.jpg", "/x/.git/config", "/a.php", "/backup.zip", "/xmlrpc", "/.env", "/cgi-bin/x"]
        result, _ = run_analysis(google_410(*paths))
        self.assertEqual(result.accepted, {})
        self.assertEqual(len(result.groups["do_quet"]), len(paths))

    def test_dot_segment_is_a_probe(self):
        result, _ = run_analysis(google_410("/a/.hidden", "/.x"))
        self.assertEqual(result.accepted, {})

    def test_ipv6_googlebot_counts(self):
        ip6 = "2001:4860:4801:10::1"
        result, _ = run_analysis([line(ip6, "/v6", 410, agent=BOT_UA)])
        self.assertEqual(sorted(result.accepted), ["/v6"])

    def test_well_known_is_not_a_probe(self):
        result, _ = run_analysis(google_410("/.well-known/x"))
        self.assertNotIn("/.well-known/x", result.groups.get("do_quet", []))

    def test_existing_row_content_sitemap_redirect_target_excluded(self):
        urls = [("/da-co", "redirect", "/dich"), ("/dich", "live", ""), ("/gone-roi", "gone", "")]
        content = ["/san-pham/ban", "/tin-tuc/nhap"]
        sitemap = ["/trong-sitemap"]
        paths = ["/da-co", "/dich", "/gone-roi", "/san-pham/ban", "/tin-tuc/nhap", "/trong-sitemap", "/ok"]
        result, _ = run_analysis(google_410(*paths), urls=urls, content=content, sitemap=sitemap)
        self.assertEqual(sorted(result.accepted), ["/ok"])
        got = self.groups(result)
        self.assertEqual(got["da_co_dong"], {"/da-co", "/dich", "/gone-roi"})
        self.assertEqual(got["trung_noi_dung"], {"/san-pham/ban", "/tin-tuc/nhap"})
        self.assertEqual(got["trong_sitemap"], {"/trong-sitemap"})

    def test_redirect_target_not_in_rows_is_excluded(self):
        urls = [("/nguon", "redirect", "/dich-ngoai-bang?x=1")]
        result, _ = run_analysis(google_410("/dich-ngoai-bang"), urls=urls)
        self.assertEqual(result.accepted, {})
        self.assertIn("/dich-ngoai-bang", result.groups["dich_redirect"])

    def test_build_public_and_system_prefix_excluded(self):
        paths = ["/san-pham", "/robots.txt", "/api/x", "/admin", "/login", "/_next/a", "/agent-md/x", "/images/a.png", "/sitemap/x.xml", "/apix"]
        result, _ = run_analysis(google_410(*paths))
        self.assertEqual(sorted(result.accepted), ["/apix"])
        self.assertEqual(len(result.groups["trung_route_build"]) + len(result.groups["tien_to_he_thong"]), 9)

    def test_any_client_2xx_3xx_excludes_but_own_tool_does_not(self):
        extra = google_410("/a", "/b", "/c") + [
            line(HUMAN, "/a/", 200), line(HUMAN, "/b", 301), line(HUMAN, "/c", 200, agent="elc-routing-compare")]
        result, _ = run_analysis(extra)
        self.assertEqual(sorted(result.accepted), ["/c"])
        self.assertEqual(result.groups["client_2xx_3xx"], ["/a", "/b"])

    def test_client_2xx_outside_14_day_window_ignored(self):
        old = [line(HUMAN, "/a", 200, day=20, month="Nov")]
        result, _ = run_analysis(google_410("/a") + old)
        self.assertEqual(sorted(result.accepted), ["/a"])

    def test_counts_include_every_group(self):
        result, _ = run_analysis(google_410("/a"))
        self.assertEqual(result.stats["google_hits"], 1)
        self.assertEqual(result.stats["accepted"], 1)


class Thresholds(unittest.TestCase):
    def names(self, result):
        return {n for n, _ in result.stops}

    def test_total_over_100(self):
        result, _ = run_analysis(google_410(*[f"/x{i}" for i in range(101)]))
        self.assertEqual(self.names(result), {"total"})

    def test_content_prefix_over_20(self):
        result, _ = run_analysis(google_410(*[f"/san-pham/x{i}" for i in range(21)]))
        self.assertEqual(self.names(result), {"content_prefix"})

    def test_client_ok_group_over_20(self):
        paths = [f"/y{i}" for i in range(21)]
        result, _ = run_analysis(google_410(*paths) + [line(HUMAN, p, 200) for p in paths])
        self.assertEqual(self.names(result), {"client_ok"})

    def test_under_thresholds_no_stops(self):
        result, _ = run_analysis(google_410(*[f"/x{i}" for i in range(100)]))
        self.assertEqual(result.stops, [])

    def test_invariant_overlap_is_fatal(self):
        env = make_env(logs=days_of_logs(extra=google_410("/a")))
        result = g.analyze(env)
        with self.assertRaisesRegex(g.Stop, "trùng"):
            g.check_invariant(result.accepted, urls={"/a": ("live", "")}, content=set(), sitemap=set(), targets=set())


class DryRun(unittest.TestCase):
    def run_dry(self, env, approved=(), **kw):
        out = tempfile.mkdtemp()
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = g.dry_run(env, Path(out), approved=set(approved))
        return code, buf.getvalue(), Path(out)

    def test_writes_file_with_run_id_and_prints_everything_when_small(self):
        env = make_env(logs=days_of_logs(extra=google_410("/a", "/b/feed", "/wp-x.php")))
        code, text, out = self.run_dry(env)
        self.assertEqual(code, 0)
        files = list(out.glob("*.json"))
        self.assertEqual(len(files), 1)
        data = json.loads(files[0].read_text())
        self.assertEqual(data["keys"], ["/a", "/b/feed"])
        self.assertRegex(data["run"], r"^20261207T030000Z-[0-9a-f]{8}$")
        self.assertEqual(files[0].name, data["run"] + ".json")
        for needle in ("/a", "/b/feed", "do_quet", "nap"):
            self.assertIn(needle, text)

    def test_large_group_prints_20_samples(self):
        env = make_env(logs=days_of_logs(extra=google_410(*[f"/x{i:02d}" for i in range(60)])))
        code, text, _ = self.run_dry(env)
        self.assertEqual(code, 0)
        self.assertIn("/x19", text)
        self.assertNotIn("/x20\n", text)

    def test_stop_writes_no_file_and_exits_3(self):
        env = make_env(logs=days_of_logs(extra=google_410(*[f"/x{i}" for i in range(101)])))
        code, text, out = self.run_dry(env)
        self.assertEqual(code, 3)
        self.assertEqual(list(out.glob("*.json")), [])
        self.assertIn("total", text)

    def test_approved_stop_writes_file_and_records_it(self):
        env = make_env(logs=days_of_logs(extra=google_410(*[f"/x{i}" for i in range(101)])))
        code, _, out = self.run_dry(env, approved={"total"})
        self.assertEqual(code, 0)
        self.assertEqual(json.loads(next(out.glob("*.json")).read_text())["approved_stops"], ["total"])

    def test_precondition_failure_exits_2_and_writes_nothing(self):
        env = make_env(logs=days_of_logs(days=5))
        code, text, out = self.run_dry(env)
        self.assertEqual(code, 2)
        self.assertEqual(list(out.glob("*.json")), [])

    def test_dry_run_never_opens_a_transaction(self):
        env = make_env(logs=days_of_logs(extra=google_410("/a")))
        self.run_dry(env)
        self.assertEqual(env.db.tx.sql, [])


class Apply(unittest.TestCase):
    def prepared(self, paths=("/a", "/b"), rows=None, later=None, **kw):
        env = make_env(logs=days_of_logs(extra=google_410(*paths)), tx_rows=rows, **kw)
        out = Path(tempfile.mkdtemp())
        with contextlib.redirect_stdout(io.StringIO()):
            g.dry_run(env, out, approved=set())
        run = next(out.glob("*.json")).stem
        return env, out, run

    def apply(self, env, out, run):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = g.apply(env, out, run)
        return code, buf.getvalue()

    def test_commit_when_count_matches(self):
        env, out, run = self.prepared(rows=lambda sql: ["/a", "/b"])
        code, _ = self.apply(env, out, run)
        self.assertEqual(code, 0)
        self.assertEqual(env.db.tx.calls, ["commit"])
        sql = env.db.tx.sql[0]
        for part in ("INSERT INTO urls (path, status, note)", "'gone'", f"'legacy-googlebot-410 {run}'",
                     "unnest(ARRAY['/a','/b']::text[])", "ON CONFLICT (path) DO NOTHING", "RETURNING path"):
            self.assertIn(part, sql)

    def test_rollback_when_fewer_rows(self):
        env, out, run = self.prepared(rows=lambda sql: ["/a"])
        code, text = self.apply(env, out, run)
        self.assertEqual(code, 1)
        self.assertEqual(env.db.tx.calls, ["rollback"])
        self.assertIn("/b", text)

    def test_rollback_when_db_raises(self):
        def boom(sql):
            raise g.DbError("check_violation")
        env, out, run = self.prepared(rows=boom)
        code, _ = self.apply(env, out, run)
        self.assertEqual(code, 1)
        self.assertEqual(env.db.tx.calls, ["rollback"])

    def test_file_older_than_24_hours_refused(self):
        env, out, run = self.prepared(rows=lambda sql: ["/a", "/b"])
        env.now = NOW + dt.timedelta(hours=25)
        code, text = self.apply(env, out, run)
        self.assertEqual(code, 2)
        self.assertEqual(env.db.tx.sql, [])
        self.assertIn("24", text)

    def test_file_with_wrong_hash_refused(self):
        env, out, run = self.prepared(rows=lambda sql: ["/a", "/b"])
        path = out / f"{run}.json"
        data = json.loads(path.read_text())
        data["keys"].append("/zzz")
        path.write_text(json.dumps(data))
        code, text = self.apply(env, out, run)
        self.assertEqual(code, 2)
        self.assertIn("hash", text)
        self.assertEqual(env.db.tx.sql, [])

    def test_forged_file_with_recomputed_hash_refused_by_reanalysis(self):
        env, out, run = self.prepared(rows=lambda sql: ["/a", "/b", "/zzz"])
        data = json.loads((out / f"{run}.json").read_text())
        keys = sorted(data["keys"] + ["/zzz"])
        data.update(keys=keys, list_hash=g.list_hash(keys))
        forged = g.make_run(NOW, keys)
        data["run"] = forged
        (out / f"{forged}.json").write_text(json.dumps(data))
        code, text = self.apply(env, out, forged)
        self.assertEqual(code, 2)
        self.assertIn("changed", text)
        self.assertEqual(env.db.tx.sql, [])

    def test_file_without_created_at_refused(self):
        env, out, run = self.prepared(rows=lambda sql: ["/a", "/b"])
        path = out / f"{run}.json"
        data = json.loads(path.read_text())
        del data["created_at"]
        path.write_text(json.dumps(data))
        code, _ = self.apply(env, out, run)
        self.assertEqual(code, 2)

    def test_empty_run_id_is_not_a_dry_run(self):
        out = tempfile.mkdtemp()
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = g.main(["--apply", "", "--out-dir", out])
        self.assertEqual(code, 2)

    def test_commit_failure_says_state_unknown(self):
        env, out, run = self.prepared(rows=lambda sql: ["/a", "/b"])
        def bad_commit():
            raise g.DbError("connection lost")
        env.db.tx.commit = bad_commit
        code, text = self.apply(env, out, run)
        self.assertEqual(code, 1)
        self.assertIn("unknown", text)

    def test_table_changed_since_dry_run_refused(self):
        env, out, run = self.prepared(rows=lambda sql: ["/a", "/b"])
        env.db.query = make_env(urls=[("/a", "live", "")]).db.query
        code, text = self.apply(env, out, run)
        self.assertEqual(code, 2)
        self.assertEqual(env.db.tx.sql, [])

    def test_bad_run_id_refused_before_any_io(self):
        env, out, _ = self.prepared()
        code, _ = self.apply(env, out, "x'; drop table urls;--")
        self.assertEqual(code, 2)
        self.assertEqual(env.db.tx.sql, [])

    def test_missing_file(self):
        env, out, _ = self.prepared()
        code, _ = self.apply(env, out, "20200101T000000Z-deadbeef")
        self.assertEqual(code, 2)


class Rollback(unittest.TestCase):
    def prepared(self):
        env = make_env(logs=days_of_logs(extra=google_410("/a", "/b")))
        out = Path(tempfile.mkdtemp())
        with contextlib.redirect_stdout(io.StringIO()):
            g.dry_run(env, out, approved=set())
        return env, out, next(out.glob("*.json")).stem

    def rollback(self, env, out, run, **kw):
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = g.rollback(env, out, run, **kw)
        return code, buf.getvalue()

    def test_commit_when_all_deleted(self):
        env, out, run = self.prepared()
        env.db.tx.rows = lambda sql: ["/a", "/b"]
        code, _ = self.rollback(env, out, run)
        self.assertEqual(code, 0)
        self.assertEqual(env.db.tx.calls, ["commit"])
        sql = env.db.tx.sql[0]
        self.assertIn(f"note = 'legacy-googlebot-410 {run}'", sql)
        self.assertIn("status = 'gone' AND entity_id IS NULL", sql)
        self.assertIn("RETURNING path", sql)

    def test_rolled_back_when_a_row_turned_live(self):
        env, out, run = self.prepared()
        env.db.tx.rows = lambda sql: ["/a"]
        code, text = self.rollback(env, out, run)
        self.assertEqual(code, 1)
        self.assertEqual(env.db.tx.calls, ["rollback"])
        self.assertIn("/b", text)

    def test_allow_missing_commits_the_partial_delete(self):
        env, out, run = self.prepared()
        env.db.tx.rows = lambda sql: ["/a"]
        code, _ = self.rollback(env, out, run, allow_missing=True)
        self.assertEqual(code, 0)
        self.assertEqual(env.db.tx.calls, ["commit"])

    def test_row_not_in_file_never_commits(self):
        env, out, run = self.prepared()
        env.db.tx.rows = lambda sql: ["/a", "/b", "/lạ"]
        code, _ = self.rollback(env, out, run, allow_missing=True)
        self.assertEqual(code, 1)
        self.assertEqual(env.db.tx.calls, ["rollback"])


class Printing(unittest.TestCase):
    def test_keys_are_printed_with_repr(self):
        env = make_env(logs=days_of_logs(extra=google_410("/a%0Ab")))
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            g.dry_run(env, Path(tempfile.mkdtemp()), approved=set())
        self.assertNotIn("/a\nb", buf.getvalue())
        self.assertIn("'/a\\nb'", buf.getvalue())


class Failures(unittest.TestCase):
    def test_broken_gz_in_main_is_a_stop_not_a_traceback(self):
        out = tempfile.mkdtemp()
        logdir = tempfile.mkdtemp()
        Path(logdir, "access.log.1.gz").write_bytes(b"not gzip")
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = g.main(["--access-logs", logdir + "/access.log*", "--out-dir", out, "--container", "no-such"])
        self.assertEqual(code, 2)
        self.assertIn("STOP", buf.getvalue())

    def test_unexpected_errors_in_analyze_become_stop(self):
        import http.client, subprocess
        for error in (http.client.IncompleteRead(b""), subprocess.TimeoutExpired("x", 1), EOFError(), KeyError("k")):
            env = make_env()
            env.http_get = lambda path, e=error: (_ for _ in ()).throw(e)
            with self.assertRaises(g.Stop):
                g.analyze(env)


class Verify(unittest.TestCase):
    def verify(self, statuses):
        env = make_env(logs=days_of_logs(extra=google_410("/a", "/b", "/c")), statuses=statuses)
        out = Path(tempfile.mkdtemp())
        with contextlib.redirect_stdout(io.StringIO()):
            g.dry_run(env, out, approved=set())
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = g.verify(env, out, next(out.glob("*.json")).stem)
        return code, buf.getvalue()

    def test_all_410(self):
        code, text = self.verify({})
        self.assertEqual(code, 0)
        self.assertIn("3/3", text)

    def test_every_key_is_asked_and_failures_are_named(self):
        asked = []
        env = make_env(logs=days_of_logs(extra=google_410("/a", "/b", "/c")))
        out = Path(tempfile.mkdtemp())
        with contextlib.redirect_stdout(io.StringIO()):
            g.dry_run(env, out, approved=set())
        env.http_status = lambda p: asked.append(p) or (404 if p == "/b" else 410)
        buf = io.StringIO()
        with contextlib.redirect_stdout(buf):
            code = g.verify(env, out, next(out.glob("*.json")).stem)
        self.assertEqual(code, 1)
        self.assertEqual(asked, ["/a", "/b", "/c"])
        self.assertIn("'/b' 404", buf.getvalue())


if __name__ == "__main__":
    unittest.main()
