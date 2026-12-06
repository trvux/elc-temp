#!/usr/bin/env python3
"""Load old URLs that Googlebot still asks for into `urls` as `gone` (routing step 1.5, task 4).

Runs on the server (stdlib only), like scripts/routing-compare/compare.py:
  ssh vps-elc 'python3 -I - --dry-run --out-dir /root/legacy-gone' < scripts/legacy-gone/import_googlebot.py
  ssh vps-elc 'python3 -I - --apply <run>'    < scripts/legacy-gone/import_googlebot.py
  ssh vps-elc 'python3 -I - --verify <run>'   < scripts/legacy-gone/import_googlebot.py
  ssh vps-elc 'python3 -I - --rollback <run>' < scripts/legacy-gone/import_googlebot.py

A path is loaded only when every request of a real Googlebot (IP in Google's list) for it got 410 from nginx
and the rules in plans/routing/13-ke-hoach-1.5.md (Task 4) leave it. The result file stays outside the repo.
--dry-run (the default) writes nothing to the database. --apply and --rollback are the only writers: one
transaction each, committed only when the row count is the expected one.
Exit 0: done. 1: failed (nothing committed). 2: stopped, a check could not pass. 3: a threshold needs the owner.
"""
import argparse, collections, datetime as dt, hashlib, http.client, ipaddress, json, os, re, subprocess, sys
import shlex, unicodedata, urllib.parse, urllib.request, zlib
from functools import lru_cache
from pathlib import Path

RANGES_URL = "https://developers.google.com/static/crawling/ipranges/common-crawlers.json"
CLOUDFLARE_URLS = ("https://www.cloudflare.com/ips-v4", "https://www.cloudflare.com/ips-v6")
OWN_AGENTS = ("elc-routing-compare", "url-inventory", "elc-markdown-audit", "url-check")
NOTE = "legacy-googlebot-410 "
RUN_ID = re.compile(r"^\d{8}T\d{6}Z-[0-9a-f]{8}$")
MIN_DAYS, WINDOW_DAYS, MAX_CLOUDFLARE, MAX_LOG_AGE_DAYS = 13, 14, 0.01, 1
MIN_CLOUDFLARE_V4, MIN_CLOUDFLARE_V6, MAX_SITEMAP_FILES = 10, 5, 20
MAX_RANGES_AGE_DAYS, MIN_RANGES = 30, 100
MAX_TOTAL, MAX_CONTENT, MAX_CLIENT_OK = 100, 20, 20
MAX_FILE_AGE = dt.timedelta(hours=24)
SAMPLES, PRINT_ALL_UP_TO = 20, 50
CONTENT_PREFIXES = ("/san-pham/", "/tin-tuc/", "/dich-vu/", "/du-an/", "/thong-tin/")
SYSTEM_PREFIXES = ("/api/", "/admin/", "/_next/", "/agent-md/", "/login", "/images/", "/logo/", "/brands/", "/fonts/", "/sitemap/")
# Names of the groups, in the order a path is tested; the first that matches takes it.
GROUPS = ("khong_phai_duong_dan", "khong_410", "410_lan_ma_khac", "md", "chu_hoa", "hai_slash", "ky_tu_la", "dai", "qua_sau",
          "do_quet", "da_co_dong", "trung_noi_dung", "trong_sitemap", "dich_redirect", "trung_route_build",
          "tien_to_he_thong", "client_2xx_3xx")
SCAN = re.compile(r"(^/\.|/\.(git|svn|aws|env|ssh|DS_Store)|\.(php\d?|asp|aspx|jsp|cgi|pl|sql|bak|old|zip|tar|gz|rar|7z|log|ini|yml|yaml|conf|sh|py|rb)$"
                  r"|/(wp-|xmlrpc|cgi-bin|vendor/|phpmyadmin|actuator|owa/|ecp/|solr|boaform|HNAP1))", re.I)
LINE = re.compile(r'^(\S+) .*?\[(\d+/\w+/\d+)[^\]]*\] "(\w+) (\S+)[^"]*" (\d{3}) \S+ "[^"]*" "([^"]*)"')


class Stop(Exception):
    """A check failed: nothing is read further and nothing is written."""


class DbError(Exception):
    pass


class Hit:
    __slots__ = ("ip", "day", "method", "uri", "status", "agent")

    def __init__(self, ip, day, method, uri, status, agent):
        self.ip, self.day, self.method, self.uri, self.status, self.agent = ip, day, method, uri, status, agent


def parse_log_line(text):
    m = LINE.match(text)
    if not m:
        return None
    ip, day, method, uri, status, agent = m.groups()
    try:
        day = dt.datetime.strptime(day, "%d/%b/%Y").date()
    except ValueError:
        return None
    # nginx writes a byte it will not print as \xHH.
    uri = re.sub(r"\\x([0-9A-Fa-f]{2})", r"%\1", uri)
    return Hit(ip, day, method, uri, int(status), agent)


# --- the router's key (shared/lib/routing/table.ts; same as compare.py) ---

def decode_run(run):
    try:
        return urllib.parse.unquote(run, errors="strict")
    except UnicodeDecodeError:
        pass
    out, i = "", 0
    while i < len(run):
        for length in (3, 6, 9, 12):
            try:
                out += urllib.parse.unquote(run[i:i + length], errors="strict")
                i += length
                break
            except UnicodeDecodeError:
                continue
        else:
            out += run[i:i + 3]
            i += 3
    return out


def route_key(path):
    def segment(text):
        parts = re.split(r"(%2[fF])", text)
        return "".join("%2F" if p.upper() == "%2F" else re.sub(r"(?:%[0-9a-fA-F]{2})+", lambda m: decode_run(m.group()), p)
                       for p in parts)
    return unicodedata.normalize("NFC", "/".join(segment(s) for s in path.split("/"))).rstrip("/") or "/"


def request_key(uri):
    """(route key, tags): `q` when a query was dropped, `s` when a trailing slash was."""
    path, query, _ = uri.partition("?")
    tags = ("q" if query else "") + ("s" if path != "/" and path.endswith("/") else "")
    return route_key(path), tags


def is_probe(key):
    """The router's isProbe (decide.ts) and a wider look used only to leave a path out."""
    path = key.lower()
    if path.startswith("/.well-known/"):
        return False
    return (bool(re.search(r"\.(php|env)$", path)) or "/.git/" in path or path.startswith("/wp-")
            or bool(re.search(r"(^|/)\.", path)) or bool(SCAN.search(key)))


# --- preconditions ---

def parse_ranges(text, now):
    try:
        data = json.loads(text)
        created = dt.datetime.fromisoformat(data["creationTime"].replace("Z", "")).replace(tzinfo=dt.timezone.utc)
        nets = [ipaddress.ip_network(p.get("ipv4Prefix") or p.get("ipv6Prefix")) for p in data["prefixes"]]
    except (ValueError, KeyError, TypeError, AttributeError) as error:
        raise Stop(f"Google IP list unreadable: {error!r}") from error
    if now - created > dt.timedelta(days=MAX_RANGES_AGE_DAYS):
        raise Stop(f"Google IP list is from {created.date()}, older than {MAX_RANGES_AGE_DAYS} days")
    if len(nets) < MIN_RANGES:
        raise Stop(f"Google IP list has {len(nets)} ranges, fewer than {MIN_RANGES}")
    return nets, created


def parse_networks(text):
    return [ipaddress.ip_network(line.strip()) for line in text.splitlines() if line.strip()]


def check_cloudflare(nets):
    v4, v6 = sum(n.version == 4 for n in nets), sum(n.version == 6 for n in nets)
    if v4 < MIN_CLOUDFLARE_V4 or v6 < MIN_CLOUDFLARE_V6:
        raise Stop(f"Cloudflare IP list has {v4} IPv4 and {v6} IPv6 ranges, fewer than {MIN_CLOUDFLARE_V4} and {MIN_CLOUDFLARE_V6}")


def matcher(nets):
    @lru_cache(maxsize=None)
    def inside(ip):
        try:
            address = ipaddress.ip_address(ip)
        except ValueError:
            return False
        return any(address in n for n in nets if n.version == address.version)
    return inside


def load(what, thunk):
    try:
        return thunk()
    except Stop:
        raise
    except (OSError, ValueError, KeyError, EOFError, zlib.error, http.client.HTTPException, subprocess.SubprocessError,
            DbError, SystemExit) as error:
        raise Stop(f"cannot read {what}: {error}") from error


def sitemap_keys(env):
    keys, queue, seen = set(), ["/sitemap.xml"], set()
    while queue:
        path = queue.pop()
        if path in seen:
            continue
        if len(seen) >= MAX_SITEMAP_FILES:
            raise OSError(f"the sitemap index lists more than {MAX_SITEMAP_FILES} files")
        seen.add(path)
        status, body = env.http_get(path)
        if status != 200:
            raise OSError(f"{path} answered {status}")
        for loc in re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", body):
            target = urllib.parse.urlsplit(loc).path
            if target.endswith(".xml"):
                queue.append(target)
            else:
                keys.add(route_key(target))
    if not keys:
        raise OSError("the sitemap lists no URL")
    return keys


# --- analysis ---

class Result:
    def __init__(self):
        self.groups = {name: [] for name in GROUPS}
        self.accepted = {}  # key -> tags
        self.stops = []     # (name, message), thresholds the owner may approve
        self.stats = {}


def check_invariant(accepted, urls, content, sitemap, targets):
    for key in accepted:
        if key in urls or key in content or key in sitemap or key in targets:
            raise Stop(f"{key} trùng một dòng urls, nội dung, sitemap hoặc đích redirect sau khi lọc")


def analyze(env):
    now = env.now
    nets, created = parse_ranges(load("Google IP ranges", lambda: env.fetch_text(RANGES_URL)), now)
    cloudflare = load("Cloudflare IP ranges", lambda: parse_networks("\n".join(env.fetch_text(u) for u in CLOUDFLARE_URLS)))
    check_cloudflare(cloudflare)
    is_google, is_cloudflare = matcher(nets), matcher(cloudflare)

    hits = [h for h in map(parse_log_line, env.log_lines()) if h]
    if not hits:
        raise Stop("nginx access log has no readable line")
    last = max(h.day for h in hits)
    if last < now.date() - dt.timedelta(days=MAX_LOG_AGE_DAYS):
        raise Stop(f"the newest line of the nginx access log is from {last}, too old (today {now.date()}): is logging off or rotation stuck?")
    first = last - dt.timedelta(days=WINDOW_DAYS - 1)
    hits = [h for h in hits if h.day >= first]
    days = sorted({h.day for h in hits})
    if len(days) < MIN_DAYS:
        raise Stop(f"nginx access log covers {len(days)} days in the last {WINDOW_DAYS}, fewer than {MIN_DAYS}")
    counted = [h for h in hits if h.ip != "127.0.0.1" and h.ip != "::1" and not any(a in h.agent for a in OWN_AGENTS)]
    total, behind = collections.Counter(h.day for h in counted), collections.Counter(h.day for h in counted if is_cloudflare(h.ip))
    for day in days:
        if total[day] and behind[day] / total[day] > MAX_CLOUDFLARE:
            raise Stop(f"{day}: {behind[day]} of {total[day]} lines carry a Cloudflare IP (real IP not restored)")

    rows = load("table urls", lambda: env.db.query("select path, status, coalesce(target, '') from urls"))
    urls = {route_key(p): (s, t) for p, s, t in rows}
    content = {route_key(r[0]) for r in load("elc_content_urls()", lambda: env.db.query("select path from elc_content_urls()"))}
    sitemap = load("sitemap", lambda: sitemap_keys(env))
    static, public = load("build manifest", env.build_paths)
    targets = {route_key(urllib.parse.urlsplit(t).path) for _, t in urls.values()
               if t.startswith("/") and not t.startswith("//")}

    google = collections.defaultdict(lambda: [set(), set()])  # key -> [statuses, tags]
    google_hits = 0
    served = collections.defaultdict(set)
    for h in hits:
        if h.method not in ("GET", "HEAD"):
            continue
        key, tags = request_key(h.uri) if h.uri.startswith("/") else (h.uri, "")
        if is_google(h.ip):
            google_hits += 1
            google[key][0].add(h.status)
            google[key][1].add(tags)
        if 200 <= h.status < 400 and not any(a in h.agent for a in OWN_AGENTS):
            served[key].add(h.status)

    result = Result()
    uri_is_path = lambda k: k.startswith("/")
    for key in sorted(google):
        codes, tags = google[key]
        placed = None
        if not uri_is_path(key):
            placed = "khong_phai_duong_dan"
        elif 410 not in codes:
            placed = "khong_410"
        elif codes - {410}:
            placed = "410_lan_ma_khac"
        elif key.endswith(".md"):
            placed = "md"
        elif key != key.lower():
            placed = "chu_hoa"
        elif "//" in key:
            placed = "hai_slash"
        elif re.search(r"[^a-z0-9\-_./]", key):
            placed = "ky_tu_la"
        elif len(key) > 200:
            placed = "dai"
        elif len([s for s in key.split("/") if s]) > 4:
            placed = "qua_sau"
        elif is_probe(key):
            placed = "do_quet"
        elif key in urls:
            placed = "da_co_dong"
        elif key in content:
            placed = "trung_noi_dung"
        elif key in sitemap:
            placed = "trong_sitemap"
        elif key in targets:
            placed = "dich_redirect"
        elif key in static or key in public:
            placed = "trung_route_build"
        elif any(key == p.rstrip("/") or key.startswith(p.rstrip("/") + "/") for p in SYSTEM_PREFIXES):
            placed = "tien_to_he_thong"
        elif served.get(key):
            placed = "client_2xx_3xx"
        if placed:
            result.groups[placed].append(key)
        else:
            result.accepted[key] = "".join(sorted(set("".join(tags))))
    check_invariant(result.accepted, urls, content, sitemap, targets)

    in_content = [k for k in result.accepted if k.startswith(CONTENT_PREFIXES)]
    if len(result.accepted) > MAX_TOTAL:
        result.stops.append(("total", f"{len(result.accepted)} paths to load, more than {MAX_TOTAL}"))
    if len(in_content) > MAX_CONTENT:
        result.stops.append(("content_prefix", f"{len(in_content)} paths under a content prefix, more than {MAX_CONTENT}"))
    if len(result.groups["client_2xx_3xx"]) > MAX_CLIENT_OK:
        result.stops.append(("client_ok", f"{len(result.groups['client_2xx_3xx'])} paths served 2xx/3xx to some client, more than {MAX_CLIENT_OK}"))
    result.stats = {"days": len(days), "first_day": str(days[0]), "last_day": str(days[-1]), "log_lines": len(hits),
                    "max_cloudflare_ratio": round(max((behind[d] / total[d] for d in days if total[d]), default=0), 5),
                    "ranges": len(nets), "ranges_created": created.isoformat(), "google_hits": google_hits,
                    "google_paths": len(google), "accepted": len(result.accepted), "content_prefix": len(in_content)}
    return result


# --- result file ---

def list_hash(keys):
    return hashlib.sha256("\n".join(sorted(keys)).encode()).hexdigest()[:8]


def make_run(now, keys):
    return f"{now.strftime('%Y%m%dT%H%M%SZ')}-{list_hash(keys)}"


def report(result):
    s = result.stats
    print(f"D1 log {s['first_day']} to {s['last_day']}: {s['days']} days, {s['log_lines']} lines, max Cloudflare-IP share {s['max_cloudflare_ratio']:.3%}")
    print(f"D2 Google IP list {s['ranges']} ranges, created {s['ranges_created']}")
    print("D3 read: urls, elc_content_urls(), sitemap, build manifest and public/")
    print(f"Googlebot GET/HEAD lines {s['google_hits']}, distinct paths {s['google_paths']}")
    for name in (*GROUPS, "nap"):
        keys = sorted(result.accepted) if name == "nap" else sorted(result.groups[name])
        if not keys:
            print(f"{name:24s} 0")
            continue
        shown = keys if name == "nap" and len(keys) <= PRINT_ALL_UP_TO else keys[:SAMPLES]
        print(f"{name:24s} {len(keys)}")
        for key in shown:
            tags = result.accepted.get(key, "") if name == "nap" else ""
            print(f"    {key!r}" + (f"  [{tags}]" if tags else ""))
        if len(shown) < len(keys):
            print(f"    ... {len(keys) - len(shown)} more")
    print(f"under a content prefix: {s['content_prefix']}")


def dry_run(env, out_dir, approved):
    try:
        result = analyze(env)
    except Stop as stop:
        print(f"STOP: {stop}")
        return 2
    report(result)
    open_stops = [(n, m) for n, m in result.stops if n not in approved]
    for name, message in open_stops:
        print(f"STOP to ask the owner [{name}]: {message}")
    if open_stops:
        print("no result file written")
        return 3
    keys = sorted(result.accepted)
    if not keys:
        print("nothing to load; no result file written")
        return 0
    run = make_run(env.now, keys)
    data = {"run": run, "created_at": env.now.isoformat(), "keys": keys, "tags": result.accepted, "list_hash": list_hash(keys),
            "approved_stops": sorted(n for n, _ in result.stops), "stats": result.stats,
            "groups": {n: len(v) for n, v in result.groups.items()}}
    out_dir.mkdir(parents=True, exist_ok=True)
    (out_dir / f"{run}.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
    print(f"run {run}: {len(keys)} paths, file {out_dir / (run + '.json')}")
    return 0


def read_run(out_dir, run):
    if not RUN_ID.match(run):
        raise Stop(f"run id {run!r} is not of the form YYYYMMDDTHHMMSSZ-xxxxxxxx")
    path = out_dir / f"{run}.json"
    try:
        data = json.loads(path.read_text())
    except (OSError, ValueError) as error:
        raise Stop(f"cannot read {path}: {error}") from error
    if not isinstance(data, dict) or not isinstance(data.get("keys"), list) or not isinstance(data.get("created_at"), str) \
            or not isinstance(data.get("approved_stops"), list):
        raise Stop(f"{path} lacks keys, created_at or approved_stops")
    if data.get("run") != run or data.get("list_hash") != list_hash(data.get("keys", [])) or run.split("-")[1] != data["list_hash"]:
        raise Stop(f"{path} does not match its own run id or list hash")
    return data


def sql_text(value):
    return "'" + value.replace("'", "''") + "'"


def sql_array(keys):
    return "ARRAY[" + ",".join(sql_text(k) for k in keys) + "]::text[]"


def finish(tx, expected, got, label, allow_missing=False):
    """COMMIT only when the rows are the ones in the file."""
    got = set(got)
    extra, missing = sorted(got - expected), sorted(expected - got)
    if extra or (missing and not allow_missing):
        tx.rollback()
        print(f"ROLLBACK: {label} {len(got)} rows, file has {len(expected)}")
        for key in extra:
            print(f"    not in file: {key!r}")
        for key in missing:
            print(f"    missing: {key!r}")
        return 1
    try:
        tx.commit()
    except (DbError, OSError) as error:
        print(f"COMMIT FAILED ({error}): state unknown, check the table before anything else")
        return 1
    print(f"COMMIT: {label} {len(got)} rows" + (f", {len(missing)} left as they were" if missing else ""))
    for key in missing:
        print(f"    left: {key!r}")
    return 0


def apply(env, out_dir, run):
    try:
        data = read_run(out_dir, run)
        age = env.now - dt.datetime.fromisoformat(data["created_at"])
        if age > MAX_FILE_AGE:
            raise Stop(f"dry-run {run} is {age} old, older than 24 hours: run --dry-run again")
        result = analyze(env)
        open_stops = [n for n, _ in result.stops if n not in data["approved_stops"]]
        if open_stops:
            raise Stop(f"thresholds exceeded now: {open_stops}")
        if sorted(result.accepted) != data["keys"]:
            now_keys, then = set(result.accepted), set(data["keys"])
            raise Stop(f"the list changed since the dry-run: {len(now_keys - then)} new, {len(then - now_keys)} gone; run --dry-run again")
    except (Stop, ValueError) as stop:
        print(f"STOP: {stop}")
        return 2
    keys, note = data["keys"], NOTE + run
    tx = env.db.transaction()
    try:
        rows = tx.execute(f"INSERT INTO urls (path, status, note) SELECT p, 'gone', {sql_text(note)} "
                          f"FROM unnest({sql_array(keys)}) AS p ON CONFLICT (path) DO NOTHING RETURNING path")
    except (DbError, OSError) as error:
        tx.rollback()
        print(f"ROLLBACK: database refused: {error}")
        return 1
    return finish(tx, set(keys), [r[0] for r in rows], "inserted")


def rollback(env, out_dir, run, allow_missing=False):
    try:
        data = read_run(out_dir, run)
    except Stop as stop:
        print(f"STOP: {stop}")
        return 2
    tx = env.db.transaction()
    try:
        rows = tx.execute(f"DELETE FROM urls WHERE note = {sql_text(NOTE + run)} AND status = 'gone' AND entity_id IS NULL RETURNING path")
    except (DbError, OSError) as error:
        tx.rollback()
        print(f"ROLLBACK: database refused: {error}")
        return 1
    return finish(tx, set(data["keys"]), [r[0] for r in rows], "deleted", allow_missing)


def verify(env, out_dir, run):
    try:
        data = read_run(out_dir, run)
    except Stop as stop:
        print(f"STOP: {stop}")
        return 2
    bad = []
    for key in data["keys"]:
        status = env.http_status(key)
        if status != 410:
            bad.append(f"{key!r} {status}")
    print(f"410: {len(data['keys']) - len(bad)}/{len(data['keys'])}")
    for line in bad:
        print(f"    {line}")
    return 1 if bad else 0


# --- the real server ---

def psql_command(database):
    """The shell command run inside the container; the database is the container's own unless one is named."""
    name = shlex.quote(database) if database else '"$POSTGRES_DB"'
    return f'psql -U "$POSTGRES_USER" -d {name} -v ON_ERROR_STOP=1 -At -q'


class PsqlTx:
    """One psql session inside `docker exec`; BEGIN is sent at once, nothing is kept unless commit() runs."""

    def __init__(self, container, database=None):
        self.proc = subprocess.Popen(["docker", "exec", "-i", container, "sh", "-c", psql_command(database)],
                                     stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        self.n = 0
        self.execute("BEGIN")
        self.execute("SET LOCAL lock_timeout = '5s'")

    def execute(self, sql):
        self.n += 1
        marker = f"<<end {self.n}>>"
        try:
            self.proc.stdin.write(f"{sql};\nselect '{marker}';\n")
            self.proc.stdin.flush()
        except OSError as error:
            raise DbError(self.proc.stderr.read().strip() or str(error)) from error
        rows = []
        for text in self.proc.stdout:
            text = text.rstrip("\n")
            if text == marker:
                return rows
            rows.append(text.split("|"))
        raise DbError(self.proc.stderr.read().strip() or "psql ended")

    def commit(self):
        self.execute("COMMIT")
        self.close()

    def rollback(self):
        try:
            if self.proc.poll() is None:
                self.execute("ROLLBACK")
        except (DbError, OSError):
            pass
        self.close()

    def close(self):
        try:
            self.proc.stdin.close()
        except OSError:
            pass
        self.proc.wait(timeout=30)
        for pipe in (self.proc.stdout, self.proc.stderr):
            pipe.close()


class PsqlDb:
    def __init__(self, container, database=None):
        self.container, self.database = container, database

    def query(self, sql):
        import csv, io
        script = f"set default_transaction_read_only = on;\ncopy ({sql}) to stdout with csv;\n"
        r = subprocess.run(["docker", "exec", "-i", self.container, "sh", "-c", psql_command(self.database)],
                           input=script, capture_output=True, text=True, timeout=120)
        if r.returncode:
            raise DbError(r.stderr.strip())
        return [row for row in csv.reader(io.StringIO(r.stdout)) if row]

    def transaction(self):
        return PsqlTx(self.container, self.database)


class RealEnv:
    def __init__(self, args):
        self.args = args
        self.now = dt.datetime.now(dt.timezone.utc)
        self.db = PsqlDb(args.container, args.database)

    def log_lines(self):
        import glob, gzip
        paths = sorted(glob.glob(self.args.access_logs))
        if not paths:
            raise Stop(f"no file matches {self.args.access_logs}")
        for path in paths:
            opener = gzip.open(path, "rt", errors="replace") if path.endswith(".gz") else open(path, errors="replace")
            with opener as log:
                yield from log

    def fetch_text(self, url):
        request = urllib.request.Request(url, headers={"User-Agent": "elc-legacy-gone"})  # follows redirects
        with urllib.request.urlopen(request, timeout=30) as response:
            return response.read().decode()

    def request(self, path):
        parts = urllib.parse.urlsplit(self.args.site)
        conn = http.client.HTTPConnection(parts.hostname, parts.port or 80, timeout=20)
        try:
            conn.request("GET", path, headers={"Host": self.args.host, "User-Agent": "url-check", "Accept": "*/*"})
            response = conn.getresponse()
            return response.status, response.read().decode("utf-8", "replace")
        finally:
            conn.close()

    http_get = request

    def http_status(self, path):
        return self.request(path)[0]

    def build_paths(self):
        build = Path(self.args.build)
        manifest = json.loads((build / ".next/server/app-paths-manifest.json").read_text())
        static = set()
        for key in manifest:
            parts = [p for p in key.split("/")[1:-1] if not (p.startswith("(") and p.endswith(")"))]
            path = "/" + "/".join(parts)
            if "[" not in path:
                static.add(path)
        public = build / "public"
        return static, {"/" + f.relative_to(public).as_posix() for f in public.rglob("*") if f.is_file()}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", help="the default: measure, print, write the result file")
    mode.add_argument("--apply", metavar="RUN", help="load the paths of a dry-run less than 24 hours old")
    mode.add_argument("--rollback", metavar="RUN", help="delete the rows that run loaded")
    mode.add_argument("--verify", metavar="RUN", help="ask the router for every loaded path, expect 410")
    ap.add_argument("--out-dir", default="/root/legacy-gone", help="where result files live (never in the repo)")
    ap.add_argument("--access-logs", default="/var/log/nginx/access.log*")
    ap.add_argument("--build", default="/var/www/elc-tem")
    ap.add_argument("--site", default="http://127.0.0.1:3000")
    ap.add_argument("--host", default="dienmayelc.com.vn")
    ap.add_argument("--container", default="elc-postgres")
    ap.add_argument("--database", help="database name; default is the container's $POSTGRES_DB")
    ap.add_argument("--approved-stops", default="", help="thresholds the owner approved: total, content_prefix, client_ok")
    ap.add_argument("--allow-missing", action="store_true", help="--rollback: commit although some rows are no longer `gone`")
    args = ap.parse_args(argv)
    env, out = RealEnv(args), Path(args.out_dir)
    try:
        if args.apply is not None:
            return apply(env, out, args.apply)
        if args.rollback is not None:
            return rollback(env, out, args.rollback, args.allow_missing)
        if args.verify is not None:
            return verify(env, out, args.verify)
        return dry_run(env, out, {s for s in args.approved_stops.split(",") if s})
    except (Stop, DbError, OSError, ValueError, KeyError, EOFError, zlib.error, http.client.HTTPException,
            subprocess.SubprocessError) as error:
        print(f"STOP: {error!r}" if not isinstance(error, Stop) else f"STOP: {error}")
        return 2


if __name__ == "__main__":
    sys.exit(main())
