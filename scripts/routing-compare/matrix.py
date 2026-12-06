#!/usr/bin/env python3
"""Matrix of expected versus actual answers, through nginx and through Next (routing step 1.5, elc-temp#68).

Read-only. Runs on the server, like compare.py:
  ssh vps-elc 'python3 -I - --stage nginx' < scripts/routing-compare/matrix.py
Every URL below comes from the table of `urls` (first `table` event of the routing stream) or from the list of
static pages of the build (static-routes.txt). The only paths written here are the few "special" ones (robots.txt,
sitemap.xml, llms*.txt, a well-known sample), the three aliases of the issue, and a made-up path that is in no table.
Exit 0: no line differs. 1: some line is LỆCH. 2: could not read the table. 3: no line differs but the matrix
is thin (WARN: a group of the table missing, most keys masked, no static list), unless --allow-thin.
Load: about 40 to a few hundred requests (3 workers, 10 s limit each).
"""
import argparse, http.client, json, re, socket, ssl, sys, unicodedata, urllib.parse, urllib.request
from collections import namedtuple
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

OWN_HOSTS = ("dienmayelc.com.vn", "www.dienmayelc.com.vn")
WORKERS = 3
TIMEOUT = 10
IMAGE = re.compile(r"\.(svg|png|jpe?g|gif|webp|ico)$", re.I)
ALIASES = ("/about", "/contact", "/privacy")
PROBE = "/elc-ma-tran-khong-co"  # in no table, in no build: the answer for a path nobody knows
MARKDOWN = "text/markdown"
DEFAULT_SPECIAL = {"/robots.txt": 200, "/sitemap.xml": 200, "/llms.txt": 200, "/llms-full.txt": 200,
                   "/.well-known/security.txt": 200}
MISSING_ROW = "(không có dòng trong bảng)"

Table = namedtuple("Table", "redirects live gone")
Expect = namedtuple("Expect", "status location cache", defaults=(None, None))
Answer = namedtuple("Answer", "status location cache")
ANY = -1  # 2xx or 3xx: a static page may redirect (login, language) without being wrong
Case = namedtuple("Case", "group path accept expect")

STAGES = {
    "nginx": "nginx still decides 308/410 and Next only logs (ROUTING=on or off): Next's own answers are not judged "
             "for what the table decides; a path no table knows is 410 (nginx allowlist), upper case 410.",
    "enforce": "ROUTING=enforce with nginx still in front: 308/410 come from nginx and from Next alike; a path "
               "that is in no table is 410 through nginx and 404 straight from Next; a client asking for Markdown "
               "on a dead URL gets 404 through nginx (its rewrite to /agent-md/gone is stopped by the router; named "
               "difference agent_md_gone) and 410 from Next. Cache-Control is judged on Next.",
    "after": "nginx rules withdrawn (step 6.3): a path that is in no table is 404, upper case 404, /x/ is 301 to /x "
             "in nginx (the shared rule) and 308 in Next, Markdown on a dead URL is 410. Cache-Control is judged "
             "on both.",
}


def nfc(text):
    return unicodedata.normalize("NFC", text)


def _decode_run(run):
    try:
        return urllib.parse.unquote(run, errors="strict")
    except UnicodeDecodeError:
        return run  # bytes that are not text stay as written


def key_of(path):
    """The router's key (shared/lib/routing/table.ts routeKey): %XX decoded except %2F, NFC, no trailing slash."""
    def segment(text):
        parts = re.split(r"(%2[fF])", text)
        return "".join("%2F" if p.upper() == "%2F" else re.sub(r"(?:%[0-9a-fA-F]{2})+", lambda m: _decode_run(m.group()), p)
                       for p in parts)
    return nfc("/".join(segment(x) for x in path.split("/"))).rstrip("/") or "/"


def encode(path):
    return urllib.parse.quote(path, safe="/%-._~!$&'()*+,;=:@")


def prefix_of(key):
    parts = key.split("/")
    return parts[1] if len(parts) > 2 else ""


def with_query(target, query):
    """The query goes before the `#`, as withQuery in table.ts."""
    head, hash_, frag = target.partition("#")
    return head + ("&" if "?" in head else "?") + query + hash_ + frag


# ---- what is expected, by stage -------------------------------------------------------------------------------

def redirect(to, stage, query=""):
    to = with_query(to, query) if query else to
    return {"nginx": Expect(308, to, "public300"), "next": None if stage == "nginx" else Expect(308, to, "public300")}


def gone(stage):
    return {"nginx": Expect(410, None, "no-store"), "next": None if stage == "nginx" else Expect(410, None, "no-store")}


def live():
    return {"nginx": Expect(200), "next": Expect(200)}


def dead(stage):
    """A path no table holds, or upper case: 410 until nginx lets go (6.3), then 404 without a long max-age."""
    if stage == "nginx":
        return {"nginx": Expect(410), "next": None}
    return {"nginx": Expect(410 if stage == "enforce" else 404, None, "short"), "next": Expect(404, None, "short")}


def markdown_gone(stage):
    if stage == "nginx":
        return {"nginx": Expect(410), "next": None}
    return {"nginx": Expect(404 if stage == "enforce" else 410, None, None if stage == "enforce" else "no-store"),
            "next": Expect(410, None, "no-store")}


def static_matcher(static):
    """(exact paths, patterns) of the static list; `[x]` is one segment, `[...x]` the rest (as static-routes.ts)."""
    exact, patterns = set(), []
    for line in static:
        path = line.strip()
        if not path.startswith("/"):
            continue
        if re.match(r"^(/[^/\[]+)?/\[slug\]$", path):
            continue  # content routes render rows of `urls`: the table decides those (static-routes.ts)
        if "[" not in path:
            exact.add(key_of(path))
            continue
        out = []
        for seg in path.split("/")[1:]:
            if re.match(r"^\[\[\.\.\..+\]\]$", seg):
                out.append("(?:/.*)?")
            elif re.match(r"^\[\.\.\..+\]$", seg):
                out.append("/.+")
            elif re.match(r"^\[.+\]$", seg):
                out.append("/[^/]+")
            else:
                out.append("/" + re.escape(seg))
        patterns.append(re.compile("^" + "".join(out) + "$"))
    return exact, patterns


def masked(table, static):
    """Keys the router answers differently from what their row says (decide.ts): a static route comes first,
    a key in more than one list keeps one row only, a redirect to nowhere passes. Returns {key: why}."""
    exact, patterns = static_matcher(static)
    has = lambda key: key in exact or any(p.match(key) for p in patterns)
    out = {}
    for key in set(table.redirects) | set(table.gone) | set(table.live):
        if has(key) or (key.endswith(".md") and has(key[:-3])):
            out[key] = "che bởi trang tĩnh"
        elif sum(key in group for group in (table.redirects, table.gone, table.live)) > 1:
            out[key] = "nằm trong nhiều danh sách"
    for key, to in table.redirects.items():
        if key in out or re.match(r"https?://", to, re.I):
            continue
        page = key_of(re.split(r"[?#]", to, maxsplit=1)[0])
        page = page[:-3] if page.endswith(".md") and page != "/.md" else page
        if page not in table.live and not has(page):
            out[key] = "đích không có (router cho đi tiếp)"
    return out


def thin(table, static, cases, static_read):
    """Reasons a pass would mean little: a group of the table not asked, most keys masked, no static list."""
    asked = {c.group for c in cases}
    out = [f"không có dòng nào của nhóm {g} trong ma trận" for g in ("redirect", "gone", "live") if g not in asked]
    total = len(set(table.redirects) | set(table.gone) | set(table.live))
    hidden = len(masked(table, static))
    if total and hidden * 2 > total:
        out.append(f"{hidden}/{total} khoá bị che, không đưa vào ma trận")
    if not static_read:
        out.append("không đọc được static-routes.txt (không có dòng trang tĩnh)")
    return out


def kind_of(table, key):
    if key in table.redirects:
        return "redirect"
    if key in table.gone:
        return "gone"
    return "live" if key in table.live else None


def by_kind(table, key, stage):
    kind = kind_of(table, key)
    return {"redirect": lambda: redirect(table.redirects[key], stage), "gone": lambda: gone(stage),
            "live": live}[kind]()


def build_cases(table, static, stage, markdown=True, special=None, per_group=3, static_limit=20, static_skip=()):
    """The rows of the matrix. `static` is the lines of static-routes.txt. Keys the router would answer
    differently from their row (see `masked`) are left out and named by `masked`."""
    special = DEFAULT_SPECIAL if special is None else special
    cases = []
    add = lambda group, path, expect, accept="*/*": cases.append(Case(group, path, accept, expect))
    skip = masked(table, static)
    keys = {"redirect": sorted(k for k in table.redirects if k not in skip),
            "gone": sorted(k for k in table.gone if k not in skip),
            "live": sorted(k for k in table.live if k not in skip)}
    known = set(keys["redirect"]) | set(keys["gone"]) | set(keys["live"])

    for kind, sample in keys.items():  # every prefix, every kind
        taken = {}
        for key in sample:
            if taken.get(prefix_of(key), 0) < per_group:
                taken[prefix_of(key)] = taken.get(prefix_of(key), 0) + 1
                add(kind, encode(key), by_kind(table, key, stage))
    seen = {}
    for key in sorted(known):  # Vietnamese paths
        kind = kind_of(table, key)
        if not key.isascii() and seen.get(kind, 0) < per_group:
            seen[kind] = seen.get(kind, 0) + 1
            add("vi", encode(key), by_kind(table, key, stage))

    for alias in ALIASES:
        if alias in skip:
            continue
        to = table.redirects.get(alias)
        label = to or (f"({alias} nằm trong live, không phải redirect)" if alias in table.live else
                       f"({alias} nằm trong gone, không phải redirect)" if alias in table.gone else MISSING_ROW)
        e = redirect(label, stage)
        e["next"] = e["next"] and Expect(308, label, "public300")
        add("alias", alias, e)

    page = next((k for k in keys["live"] if k != "/"), None)
    if page:
        add("slash", encode(page) + "/", {"nginx": Expect(301, page), "next": Expect(308, page)})
        if page.upper() != page and page.upper() not in known:
            add("uppercase", encode(page.upper()), dead(stage))
        if markdown:
            add("md_live", encode(page) + ".md", live())
    if keys["redirect"]:
        first = keys["redirect"][0]
        add("query", encode(first) + "?k=1", redirect(table.redirects[first], stage, "k=1"))
    dead_gone = next((k for k in keys["gone"] if k != "/"), None)
    if dead_gone and markdown:
        add("md_gone", encode(dead_gone), markdown_gone(stage), MARKDOWN)
    add("no_row", (("/" + prefix_of(page) if page and prefix_of(page) else "")) + PROBE, dead(stage))

    asked = {c.path for c in cases} | set(special)
    images = 0
    others = 0
    for line in sorted(set(static)):
        path = line.strip()
        if not path.startswith("/") or "[" in path or path.startswith("/_next") or path in known or path in asked:
            continue
        if any(path.startswith(prefix) for prefix in static_skip):
            continue
        if IMAGE.search(path):
            if images < 5:
                images += 1
                add("image", encode(path), live())
        elif others < static_limit:
            others += 1
            add("static", encode(path), {"nginx": Expect(ANY), "next": Expect(ANY)})
    for path, status in sorted(special.items()):
        add("special", path, {"nginx": Expect(status), "next": Expect(status)})
    return cases


# ---- judging --------------------------------------------------------------------------------------------------

def norm_location(location):
    to = urllib.parse.urlsplit(location)
    if to.netloc and to.netloc.lower() in OWN_HOSTS:
        location = urllib.parse.urlunsplit(("", "", to.path, to.query, ""))
    path, sep, query = location.partition("?")
    return nfc(urllib.parse.unquote(path)) + sep + query


def same_location(actual, expected):
    return actual is not None and norm_location(actual) == norm_location(expected)


def cache_ok(kind, header):
    header = (header or "").lower()
    if kind == "public300":
        return "public" in header and re.search(r"(^|[ ,])max-age=300(,|$)", header) is not None
    if kind == "no-store":
        return "no-store" in header
    ages = [int(n) for n in re.findall(r"(?:s-maxage|max-age)=(\d+)", header)]  # "short": nothing longer than 5 minutes
    return all(n <= 300 for n in ages)


def checks_cache(stage, role):
    """Cache-Control is Next's word at enforce; after nginx let go, nginx passes it through."""
    return stage == "after" or (stage == "enforce" and role == "next")


def judge(expect, answer, check_cache):
    """"" when the answer is the expected one, otherwise what differs."""
    if answer is None:
        return "no answer"
    problems = []
    if expect.status == ANY:
        if not 200 <= answer.status < 400:
            problems.append(f"status {answer.status}, expected 2xx/3xx")
    elif answer.status != expect.status:
        problems.append(f"status {answer.status}, expected {expect.status}")
    elif expect.location is not None and not same_location(answer.location, expect.location):
        problems.append(f"Location {answer.location}, expected {expect.location}")
    if check_cache and expect.cache and answer.status == expect.status and not cache_ok(expect.cache, answer.cache):
        problems.append(f"Cache-Control {answer.cache!r}, expected {expect.cache}")
    return "; ".join(problems)


# ---- asking -----------------------------------------------------------------------------------------------------

class LoopbackTLS(http.client.HTTPSConnection):
    """nginx on this machine: the site's SNI (other names are refused), certificate not checked."""

    def connect(self):
        context = ssl._create_unverified_context()
        sock = socket.create_connection((self.host, self.port), self.timeout)
        self.sock = context.wrap_socket(sock, server_hostname=OWN_HOSTS[0])


def ask(base, path, accept="*/*"):
    """Answer, without following; None when the server gave none (nginx hangs up with 444: status 444)."""
    parts = urllib.parse.urlsplit(base)
    cls = LoopbackTLS if parts.scheme == "https" else http.client.HTTPConnection
    conn = cls(parts.hostname, parts.port, timeout=TIMEOUT)
    try:
        conn.request("GET", path, headers={"Host": OWN_HOSTS[0], "User-Agent": "elc-routing-matrix", "Accept": accept})
        response = conn.getresponse()
        response.read()
        location = response.getheader("Location")
        if location:  # header bytes arrive as latin-1
            location = location.encode("latin-1").decode("utf-8", "replace")
        return Answer(response.status, location, response.getheader("Cache-Control"))
    except http.client.RemoteDisconnected:
        return Answer(444, None, None)
    except (OSError, http.client.HTTPException, ValueError) as error:
        return Answer(0, None, f"error: {error.__class__.__name__}")
    finally:
        conn.close()


def read_table(url):
    """The first `table` event of the routing stream."""
    try:
        with urllib.request.urlopen(url, timeout=TIMEOUT) as response:
            event = b"message"
            for line in response:
                if line.startswith(b"event:"):
                    event = line[6:].strip()
                elif line.startswith(b"data: ") and event == b"table":
                    body = json.loads(line[6:])
                    return Table({key_of(r["from"]): r["to"] for r in body["redirects"]},
                                 {key_of(p) for p in body["live"]}, {key_of(p) for p in body["gone"]})
    except (OSError, ValueError, KeyError, TypeError) as error:
        raise SystemExit(f"cannot read the table from {url}: {error}") from error
    raise SystemExit(f"no table event in {url}")


def show(expect, answer):
    exp = ("2xx/3xx" if expect.status == ANY else str(expect.status)) + (f" -> {expect.location}" if expect.location else "")
    if answer is None or answer.status == 0:
        return exp, answer.cache if answer else "no answer"
    act = str(answer.status) + (f" -> {answer.location}" if answer.location else "")
    return exp, act + (f" [{answer.cache}]" if answer.cache else "")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, epilog="Stages (what is expected differs by stage):\n" + "\n".join(
        f"  {name}: {text}" for name, text in STAGES.items()), formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--stage", choices=sorted(STAGES), required=True,
                    help="nginx = before enforce; enforce = ROUTING=enforce, nginx in front; after = nginx rules withdrawn")
    ap.add_argument("--nginx", default="https://127.0.0.1")
    ap.add_argument("--next", default="http://127.0.0.1:3000")
    ap.add_argument("--stream", default="http://127.0.0.1:8090/routing-stream")
    ap.add_argument("--static-routes", default="/var/www/elc-tem/static-routes.txt",
                    help="list of the static pages of the build (one path per line); skipped when absent")
    ap.add_argument("--no-markdown", dest="markdown", action="store_false",
                    help="leave out the .md and Accept: text/markdown rows (switch off when elc-temp#84 is done)")
    ap.add_argument("--special", action="append", default=[], metavar="PATH=STATUS",
                    help="add or change a special path (robots.txt, sitemap.xml, llms*.txt, .well-known sample)")
    ap.add_argument("--indexnow-key", help="name of the IndexNow key; its file /<key>.txt is expected to be 200")
    ap.add_argument("--per-group", type=int, default=3, help="rows sampled per kind and prefix (1 to 20)")
    ap.add_argument("--static-limit", type=int, default=20,
                    help="static pages asked (0 to 200); 2xx and 3xx both count as right for them")
    ap.add_argument("--static-skip", action="append", default=[], metavar="PREFIX",
                    help="do not ask static pages that start with PREFIX (login, nginx-blocked routes)")
    ap.add_argument("--allow-thin", action="store_true",
                    help="exit 0 even when the matrix is thin (a group missing, most keys masked, no static list)")
    ap.add_argument("--workers", type=int, default=WORKERS, help="parallel requests (1 to 6)")
    args = ap.parse_args(argv)
    if not (1 <= args.per_group <= 20 and 0 <= args.static_limit <= 200 and 1 <= args.workers <= 6):
        ap.error("--per-group 1..20, --static-limit 0..200, --workers 1..6")

    special = dict(DEFAULT_SPECIAL)
    for item in args.special:
        path, _, status = item.rpartition("=")
        if not path.startswith("/") or not status.isdigit():
            ap.error(f"--special wants /path=STATUS, got {item!r}")
        special[path] = int(status)
    if args.indexnow_key:
        special[f"/{args.indexnow_key}.txt"] = 200
    try:
        table = read_table(args.stream)
    except SystemExit as error:
        print(error, file=sys.stderr)
        return 2
    static, static_read = [], False
    path = Path(args.static_routes)
    if path.is_file():
        static = path.read_text().split("\n")
        static_read = True
    else:
        print(f"note: {path} not found: no static page rows")
    for key, why in sorted(masked(table, static).items()):
        print(f"note: {key} không đưa vào ma trận ({why})")
    cases = build_cases(table, static, args.stage, args.markdown, special, args.per_group,
                        args.static_limit, tuple(args.static_skip))
    warnings = thin(table, static, cases, static_read)
    for w in warnings:
        print(f"WARN: {w}")
    bases = {"nginx": args.nginx, "next": args.next}
    jobs = [(c, role) for c in cases for role in ("nginx", "next") if c.expect[role] is not None]

    def run(job):
        case, role = job
        return ask(bases[role], case.path, case.accept)

    with ThreadPoolExecutor(args.workers) as pool:
        answers = list(pool.map(run, jobs))
    bad = 0
    for (case, role), answer in zip(jobs, answers):
        expect = case.expect[role]
        problem = judge(expect, answer, checks_cache(args.stage, role))
        exp, act = show(expect, answer)
        bad += bool(problem)
        print(f"{case.group:9} {role:5} {case.path} | mong đợi {exp} | thực tế {act} | {'LỆCH ' + problem if problem else 'KHỚP'}")
    print(f"{bad} LỆCH / {len(jobs)} dòng (stage {args.stage})")
    if bad:
        return 1
    if warnings and not args.allow_thin:
        print("WARN: ma trận mỏng, không tính là đạt (exit 3); dùng --allow-thin nếu chủ ý")
        return 3
    return 0


if __name__ == "__main__":
    sys.exit(main())
