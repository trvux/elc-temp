#!/usr/bin/env python3
"""Compare every known redirect through nginx and through the Next router (routing step 0.3).

Read-only. Runs on the server:
  ssh vps-elc 'python3 -I - [--approved name,name]' < scripts/routing-compare/compare.py
Exit 0: every difference has an approved reason. 1: some are not approved. 2: could not measure.
"""
import argparse, collections, csv, datetime, http.client, importlib.util, io, json, os, re, socket, ssl, sys, time, unicodedata
import statistics, threading, urllib.parse, urllib.request, uuid
from concurrent.futures import ThreadPoolExecutor
from collections import namedtuple
from pathlib import Path

SITE = "https://dienmayelc.com.vn"
OWN_HOSTS = ("dienmayelc.com.vn", "www.dienmayelc.com.vn")
MARK = "elc_cmp"
IMAGE = re.compile(r"\.(svg|png|jpe?g|gif|webp)$", re.I)

# ledger: redirect sources in the database; stream: sources elc-go sends to the router;
# aliases: what live.py adds on its own, source -> target; static: pages and files of the build.
# ledger_status: route key -> (status, keep_gone) of every row of `urls`; only the sweep needs it.
Facts = namedtuple("Facts", "ledger stream aliases static ledger_status", defaults=({},))
# What the router decided for one request: kind is pass, 308, 410, 404 or target-not-found.
Router = namedtuple("Router", "kind target")
# Reasons that name a real fault: no run with one of them can succeed.
NEVER_APPROVED = {"live_broken", "live_not_200", "unexplained"}


def nfc(text):
    return unicodedata.normalize("NFC", text)


def encode(path):
    return urllib.parse.quote(path, safe="/%-._~!$&'()*+,;=:@")


def variants(source):
    """The requests that must be answered alike: (kind, percent-encoded path)."""
    out = [("stored", encode(source))]
    if nfc(source) != source:
        out.append(("nfc", encode(nfc(source))))
    if source != "/" and not source.endswith("/"):
        out.append(("slash", encode(source) + "/"))
        if not source.endswith(".md"):
            out.append(("md", encode(source) + ".md"))
    return out


def normal_target(target):
    """One spelling of a redirect target: own origin dropped, decoded, NFC, without our marker."""
    parts = urllib.parse.urlsplit(target)
    origin = "" if parts.netloc in OWN_HOSTS or not parts.netloc else f"{parts.scheme}://{parts.netloc}"
    query = "&".join(p for p in parts.query.split("&") if p and not p.startswith(MARK + "="))
    out = origin + nfc(urllib.parse.unquote(parts.path))
    out += "?" + query if query else ""
    return out + ("#" + parts.fragment if parts.fragment else "")


def decisions(lines, run_id):
    """The router's decisions for the requests of this run: request id -> target."""
    found = {}
    for line in lines:
        start = line.find('{"')
        if start < 0:
            continue
        try:
            entry = json.loads(line[start:])
            target = entry["target"]
        except (ValueError, KeyError, TypeError):
            continue
        mark = re.search(rf"[?&]{MARK}=({re.escape(run_id)}-\d+)", target)
        if mark:
            found[mark.group(1)] = target
    return found


def markdown_twin(target):
    """Where the router sends `/x.md` when `/x` redirects to `target` (table.ts, twinTarget)."""
    if urllib.parse.urlsplit(target).netloc or "?" in target or "#" in target:
        return target
    return "/index.md" if target == "/" else target + ".md"


def reason(kind, source, nginx, router, facts, stored):
    """None when both decide the same, otherwise the name of why they differ. nginx and router are
    (status, redirect target or None); stored is nginx's target for the source as written.
    A named reason fits one exact shape of difference, so approving it approves nothing else."""
    theirs, ours = (normal_target(t) if t else None for t in (nginx[1], router[1]))
    if theirs == ours:
        return None
    base = normal_target(stored) if stored else None
    if theirs and not ours:
        alias = source + ".md" if kind == "md" else source
        expected = facts.aliases.get(alias)
        if (expected and theirs == normal_target(expected)
                and not {source, alias} & (facts.ledger | facts.stream)):
            return "alias_not_in_ledger"
        if IMAGE.search(source):
            return "image_extension"
    if ours and not theirs:
        if source in facts.static:
            return "static_collision"
        if base and kind == "md" and nginx[0] == 410 and ours == markdown_twin(base):
            return "markdown_twin"
        if base and kind == "nfc" and ours == base:
            return "nfd_source"
    return "unexplained"


def decisions_by_mark(lines, run_id):
    """Every decision the router logged for the requests of this run: mark -> Router."""
    found = {}
    for line in lines:
        start = line.find('{"')
        if start < 0:
            continue
        try:
            entry = json.loads(line[start:])
            mark = entry["mark"]
            decision = entry["decision"]
        except (ValueError, KeyError, TypeError):
            continue
        if not isinstance(mark, str) or not mark.startswith(run_id + "-"):
            continue
        if decision == "pass":
            found[mark] = Router(entry.get("reason", "pass"), entry.get("wanted"))
        else:
            found[mark] = Router(str(decision), entry.get("target"))
    return found


ACCESS_LINE = re.compile(r'\[(\d+/\w+/\d+)[^\]]*\] "(?:GET|HEAD) (\S+)[^"]*" \d{3} \S+ "[^"]*" "([^"]*)"')


def log_paths(lines, own_agents):
    """Paths of the GET and HEAD requests in an nginx access log, query dropped, tools of ours left out:
    (Counter of percent-encoded paths, (first day, last day) or None)."""
    paths, days = collections.Counter(), []
    for line in lines:
        match = ACCESS_LINE.search(line)
        if not match:
            continue
        day, target, agent = match.groups()
        if not target.startswith("/") or any(own in agent for own in own_agents):
            continue
        try:
            days.append(datetime.datetime.strptime(day, "%d/%b/%Y").date())
        except ValueError:
            continue
        # nginx writes a byte it will not print as \xHH.
        paths[re.sub(r"\\x([0-9A-Fa-f]{2})", r"%\1", target.split("?")[0])] += 1
    return paths, ((min(days), max(days)) if days else None)


def inventory_paths(csv_text):
    """Decoded paths of the site's own URLs in the output of scripts/url-inventory."""
    found = set()
    for row in csv.DictReader(io.StringIO(csv_text)):
        parts = urllib.parse.urlsplit((row.get("url") or "").strip())
        if (parts.netloc and parts.netloc not in OWN_HOSTS) or not parts.path.startswith("/"):
            continue
        found.add(parts.path)
    return found


def decode_run(run):
    """A run of %XX: decoded as UTF-8 where it is, and every byte that is not part of a character stays as written."""
    try:
        return urllib.parse.unquote(run, errors="strict")
    except UnicodeDecodeError:
        pass
    out, i = "", 0
    while i < len(run):
        for length in (3, 6, 9, 12):  # one UTF-8 character is one to four bytes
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
    """The router's key for a path (shared/lib/routing/table.ts): decoded except %2F, NFC, no trailing slash."""
    def segment(text):
        parts = re.split(r"(%2[fF])", text)
        return "".join("%2F" if p.upper() == "%2F" else re.sub(r"(?:%[0-9a-fA-F]{2})+", lambda m: decode_run(m.group()), p)
                       for p in parts)
    return nfc("/".join(segment(s) for s in path.split("/"))).rstrip("/") or "/"


def page_key(key):
    """`/x.md` is the Markdown twin of `/x`."""
    if key.endswith(".md") and key != "/.md":
        base = key[:-3]
        return "/" if base == "/index" else base
    return key


def has_upper(path):
    """nginx's $elc_upper (elc-normalize.conf), tried on the decoded path as nginx's $uri is."""
    decoded = urllib.parse.unquote(path)  # bytes that are not text become U+FFFD, never a capital
    return bool(re.match(r"/[^/]*[A-Z]", decoded) or re.match(r"/(san-pham|tin-tuc|du-an|dich-vu|thong-tin)/.*[A-Z]", decoded))


def same_place(path, *targets):
    """Every target is the path with repeated slashes squeezed, trailing slash or not, same query."""
    def spelled(p):
        bare, mark, query = p.partition("?")
        return bare.rstrip("/") + mark + query
    squeezed = spelled(normal_target(re.sub(r"/{2,}", "/", path.split("?")[0]) + path[len(path.split("?")[0]):]))
    return all(t and spelled(normal_target(t)) == squeezed for t in targets)


def judge(path, nginx, router, next_resp, facts, stored):
    """None when nginx and the router (with Next behind it) answer alike, otherwise the name of why not.
    nginx and next_resp are (status, Location or None); router is a Router; stored is nginx's redirect
    target for the page of a Markdown twin."""
    key = route_key(path)
    base = page_key(key)
    status, next_status = nginx[0], next_resp[0]
    if status == 200:
        if router.kind in ("308", "404", "410"):
            return "live_broken"
        return None if next_status == 200 else "live_not_200"
    if router.kind == "410":
        return None if status == 410 else "unexplained"
    same = next_status == status and normal_target(next_resp[1] or "") == normal_target(nginx[1] or "")
    if router.kind != "308" and same and next_status < 500:
        return None
    if (router.kind == "pass" and path.startswith("//") and 300 <= status < 400 and 300 <= next_status < 400
            and same_place(path, nginx[1], next_resp[1])):
        return "double_slash"  # nginx drops the trailing slash first, Next squeezes the slashes first
    if 300 <= status < 400 or router.kind == "308":
        kind = "md" if key.endswith(".md") else "stored"
        # an alias's Markdown twin is the alias plus ".md": `reason` adds the suffix itself
        return reason(kind, base if kind == "md" else path, nginx, (next_status, router.target if router.kind == "308" else None), facts, stored)
    if status in (400, 403, 405, 444) and (next_status < 500 or router.kind == "404") and not 200 <= next_status < 300:
        return "nginx_only"  # nginx refused it before Next saw it, whatever the router would say
    if router.kind == "404":
        return "probe_pattern" if status == 410 else "unexplained"
    if next_status >= 500:
        return "server_error"
    if status == 410:
        if next_status == 404 and has_upper(path):
            return "uppercase"
        if path.startswith("/admin") and not re.match(r"/admin(/|$)", path) and next_status == 307 and "/login" in (next_resp[1] or ""):
            return "admin_prefix"  # Next's session gate matches every path that starts with /admin
        if "//" in path.split("?")[0] and 300 <= next_status < 400:
            return "double_slash"  # Next squeezes repeated slashes with a 308 before the router sees the path
        if path.endswith("/") and path != "/" and next_status != 404:
            return "slash_variant"
        if (key in facts.static or base in facts.static) and next_status != 404:
            return "static_route"
        if path.startswith("/agent-md/"):
            return "agent_md_external"
        if next_status == 404:
            row = facts.ledger_status.get(key) or facts.ledger_status.get(base)
            if row is None:
                return "no_row"
            if row[0] == "undecided":
                return "undecided"
            if row == ("draft", False):
                return "draft"
        return "unexplained"
    if status in (400, 403, 405, 444) and not 200 <= next_status < 300:
        return "nginx_only"
    return "unexplained"


def static_paths(manifest):
    """Pages and route handlers of the build that have no parameter."""
    found = set()
    for key in manifest:
        parts = [p for p in key.split("/")[1:-1] if not (p.startswith("(") and p.endswith(")"))]
        path = "/" + "/".join(parts)
        if "[" not in path:
            found.add(path)
    return found


def odd_sources(sources, static_paths, public_files):
    """Sources the router or nginx could treat specially (AC 6), by kind."""
    taken = static_paths | public_files
    kinds = {
        "percent": lambda s: "%" in s,
        "not_nfc": lambda s: nfc(s) != s,
        "uppercase": lambda s: re.sub(r"%[0-9A-Fa-f]{2}", "", s) != re.sub(r"%[0-9A-Fa-f]{2}", "", s).lower(),
        "image_extension": lambda s: bool(IMAGE.search(s)),
        "static_collision": lambda s: s in taken,
    }
    return {name: sorted(s for s in sources if test(s)) for name, test in kinds.items()}


class MeasureError(Exception):
    pass


class LoopbackTLS(http.client.HTTPSConnection):
    """nginx on this machine: the site's SNI (other names are refused), certificate not checked."""

    def connect(self):
        context = ssl._create_unverified_context()
        sock = socket.create_connection((self.host, self.port), self.timeout)
        self.sock = context.wrap_socket(sock, server_hostname=OWN_HOSTS[0])


def request(base, path, accept="*/*", strict=True, closed=None):
    """(status, Location or None), without following. Not strict: a 5xx is an answer. `closed` is the
    status to report when the server hangs up without one (nginx does that with 444)."""
    parts = urllib.parse.urlsplit(base)
    cls = LoopbackTLS if parts.scheme == "https" else http.client.HTTPConnection
    conn = cls(parts.hostname, parts.port, timeout=30)
    try:
        conn.request("GET", path, headers={"Host": OWN_HOSTS[0], "User-Agent": "elc-routing-compare", "Accept": accept})
        response = conn.getresponse()
        response.read()
        location = response.getheader("Location")
        if location:  # header bytes arrive as latin-1
            location = location.encode("latin-1").decode("utf-8", "replace")
        status = response.status
    except http.client.RemoteDisconnected as error:
        if closed is None:
            raise MeasureError(f"{base}{path}: {error}") from error
        return closed, None
    except (OSError, http.client.HTTPException, ValueError) as error:
        raise MeasureError(f"{base}{path}: {error}") from error
    finally:
        conn.close()
    if strict and status >= 500:
        raise MeasureError(f"{base}{path}: status {status}")
    return status, location


def ask(base, path, accept="*/*", strict=True, closed=None):
    """One request, following only the removal of a trailing slash (nginx and Next both do it first)."""
    status, location = request(base, path, accept, strict, closed)
    bare, _, query = path.partition("?")
    if location and bare.endswith("/"):
        to = urllib.parse.urlsplit(location)
        if urllib.parse.unquote(to.path) == urllib.parse.unquote(bare.rstrip("/")):
            path = bare.rstrip("/") + ("?" + query if query else "")
            status, location = request(base, path, accept, strict, closed)
    return status, location


def stream_table(url):
    try:
        with urllib.request.urlopen(url, timeout=10) as response:
            for line in response:
                if line.startswith(b"data: "):
                    table = json.loads(line[6:])
                    return table["version"], {r["from"] for r in table["redirects"]}
    except (OSError, ValueError) as error:
        raise MeasureError(f"routing stream: {error}") from error
    raise MeasureError("routing stream: no table")


def map_sources(text):
    keys = re.findall(r'^\s*"((?:[^"\\]|\\.)*)"\s+"', text, re.M)
    return {re.sub(r"\\(.)", r"\1", key).rstrip("/") or "/" for key in keys}


def read_log(path, offset):
    """Lines written since `offset`; a shorter file means it was rotated or cut."""
    if os.path.getsize(path) < offset:
        raise MeasureError(f"log {path} was cut or rotated during the run")
    with open(path, "rb") as log:
        log.seek(offset)
        return log.read().decode("utf-8", "replace").splitlines()


def load_live(path):
    sys.dont_write_bytecode = True  # this script only reads the server
    spec = importlib.util.spec_from_file_location("live", path)
    live = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(live)
    return live


def build_files(build):
    manifest = json.loads(Path(build, ".next/server/app-paths-manifest.json").read_text())
    public = Path(build, "public")
    files = {"/" + f.relative_to(public).as_posix() for f in public.rglob("*") if f.is_file()}
    return static_paths(manifest), files


def check_router(args, source, run_id):
    """Fails when a known redirect leaves no decision: router off, no table, or wrong log."""
    offset = os.path.getsize(args.log)
    mark = f"{run_id}-0"
    request(args.next, f"{encode(source)}?{MARK}={mark}")
    for _ in range(25):
        if mark in decisions(read_log(args.log, offset), run_id):
            return
        time.sleep(0.2)
    raise MeasureError(f"router logs nothing for {source}: is it off, without a table, or logging elsewhere?")


def measure(args):
    live = load_live(args.live)
    if args.sources:
        known = json.loads(Path(args.sources).read_text())
        ledger, table = set(known["ledger"]), set(known["table"])
    else:
        ledger = {p for p, in live.query("select path from urls where status = 'redirect'")}
        table = {p.rstrip("/") or "/" for p, in live.query("select from_path from redirects")}
    version, stream = stream_table(args.stream)
    aliases = {a + suffix: b + suffix for a, b in live.AGENT_ALIASES.items() for suffix in ("", ".md")}
    mapped = map_sources(Path(args.map).read_text())
    pages, files = build_files(args.build)
    facts = Facts(ledger=ledger, stream=stream, aliases=aliases, static=pages | files)
    sources = sorted(ledger | table | stream | mapped | set(aliases))

    run_id = uuid.uuid4().hex[:8]
    canary = next((s for s in sorted(stream) if s.isascii() and not s.endswith(".md")), None)
    if canary is None:
        raise MeasureError("routing table has no redirect to test with")
    check_router(args, canary, run_id)

    offset = os.path.getsize(args.log)
    answers, errors = [], []
    for source in sources:
        for kind, path in variants(source):
            mark = f"{run_id}-{len(answers) + len(errors) + 1}"
            try:
                theirs = ask(args.nginx, f"{path}?{MARK}={mark}")
                ours = ask(args.next, f"{path}?{MARK}={mark}")
                answers.append((mark, kind, source, theirs, ours[0]))
            except MeasureError as error:
                errors.append((kind, source, str(error)))
    time.sleep(args.settle)
    logged = decisions(read_log(args.log, offset), run_id)

    redirected = lambda status, location: location if 300 <= status < 400 else None
    stored = {source: redirected(*theirs) for _, kind, source, theirs, _ in answers if kind == "stored"}
    differences = []
    for mark, kind, source, (status, location), router_status in answers:
        nginx = (status, redirected(status, location))
        router = (router_status, logged.get(mark))
        why = reason(kind, source, nginx, router, facts, stored.get(source))
        if why:
            differences.append((why, kind, source, nginx, router))
    odd = odd_sources(sources, pages, files)
    return version, len(sources), len(answers) + len(errors), differences, errors, odd


def shown(answer):
    return f"{answer[0]} {normal_target(answer[1]) if answer[1] else '-'}"


OWN_AGENTS = ("elc-routing-compare", "url-inventory", "elc-markdown-audit", "url-check")
ACCEPTS = ("*/*", "text/markdown")


def read_chunk(path, offset):
    """(complete lines written since `offset`, the offset after them). A last line that is still being
    written stays for the next read. A shorter file than `offset` was cut or rotated."""
    if os.path.getsize(path) < offset:
        raise MeasureError(f"log {path} was cut or rotated during the run")
    with open(path, "rb") as log:
        log.seek(offset)
        data = log.read()
    end = data.rfind(b"\n") + 1
    return data[:end].decode("utf-8", "replace").splitlines(), offset + end


class LogTail:
    """New complete lines of every file matching a pattern."""

    def __init__(self, pattern):
        self.pattern, self.offsets = pattern, {}
        for path in self.files():
            self.offsets[path] = os.path.getsize(path)

    def files(self):
        import glob
        return sorted(glob.glob(self.pattern))

    def read(self):
        lines = []
        for path in self.files():
            found, self.offsets[path] = read_chunk(path, self.offsets.get(path, 0))
            lines += found
        return lines


def open_text(path):
    import gzip
    return gzip.open(path, "rt", errors="replace") if path.endswith(".gz") else open(path, errors="replace")


def read_access_logs(pattern):
    import glob
    paths, days, requests = collections.Counter(), [], 0
    for path in sorted(glob.glob(pattern)):
        with open_text(path) as log:
            found, span = log_paths(log, OWN_AGENTS)
        paths += found
        requests += sum(found.values())
        days += list(span or ())
    return paths, ((min(days), max(days)) if days else None), requests


def load_ledger(args, live):
    if args.ledger_json:
        rows = json.loads(Path(args.ledger_json).read_text())
        return {route_key(p): (status, bool(keep)) for p, (status, keep) in rows.items()}
    return {route_key(p): (status, keep == "t") for p, status, keep in
            live.query("select path, status, keep_gone from urls")}


def sweep_measure(args):
    live = load_live(args.live)
    ledger_status = load_ledger(args, live)
    version, stream = stream_table(args.stream)
    aliases = {a + suffix: b + suffix for a, b in live.AGENT_ALIASES.items() for suffix in ("", ".md")}
    pages, files = build_files(args.build)
    ledger = {p for p, (status, _) in ledger_status.items() if status == "redirect"}
    facts = Facts(ledger=ledger, stream=stream, aliases=aliases, static=pages | files, ledger_status=ledger_status)

    in_log, span, log_requests = read_access_logs(args.access_logs)
    if span is None or (span[1] - span[0]).days + 1 < args.min_days:
        have = 0 if span is None else (span[1] - span[0]).days + 1
        raise MeasureError(f"the nginx access log covers {have} days, fewer than the {args.min_days} the check needs")
    from_inventory = {encode(p) for p in inventory_paths(Path(args.inventory).read_text())} if args.inventory else set()
    from_ledger = {encode(p) for p in ledger_status}
    paths = sorted(set(in_log) | from_inventory | from_ledger)
    if args.limit and len(paths) > args.limit:
        paths = paths[:: max(1, len(paths) // args.limit)][: args.limit]

    canary = next((s for s in sorted(stream) if s.isascii() and not s.endswith(".md")), None)
    if canary is None:
        raise MeasureError("routing table has no redirect to test with")
    controls = [(encode(canary), "308"), ("/wp-login.php", "404")]

    run_id = uuid.uuid4().hex[:8]
    tail = LogTail(args.router_logs)
    decided, results, errors = {}, [], []
    counter = [0]
    lock = threading.Lock()
    state = {"failures": 0, "tripped": False}
    latencies = []

    def mark():
        with lock:
            counter[0] += 1
            return f"{run_id}-{counter[0]}"

    def measure_one(path, accept):
        if state["tripped"]:
            return
        tag = mark()
        key = f"{path}?{MARK}={tag}"
        try:
            nginx = ask(args.nginx, key, accept, strict=False)
            began = time.monotonic()
            nxt = ask(args.next, key, accept, strict=False)
            with lock:
                latencies.append(time.monotonic() - began)
            stored = None
            if page_key(route_key(path)) != route_key(path) and nginx[0] == 410:
                stored = ask(args.nginx, encode(page_key(route_key(path))), strict=False)[1]
        except MeasureError as error:
            with lock:
                errors.append((accept, path, str(error)))
                state["failures"] += 1
                state["tripped"] = state["failures"] >= args.breaker
            return
        # A fault is a connection that fails, or nginx or Next failing for a path nginx serves.
        failing = nginx[0] >= 500 or (nxt[0] >= 500 and nginx[0] == 200)
        with lock:
            state["failures"] = state["failures"] + 1 if failing else 0
            state["tripped"] = state["failures"] >= args.breaker
            results.append((tag, accept, path, nginx, nxt, stored))

    def settle(wanted):
        """Read the router logs until every wanted mark is there, or the wait is over."""
        for _ in range(max(1, int(args.settle / 0.2)) * 5):
            decided.update(decisions_by_mark(tail.read(), run_id))
            if all(m in decided for m in wanted):
                return True
            time.sleep(0.2)
        return False

    batch = max(1, args.batch)
    with ThreadPoolExecutor(max_workers=max(1, min(args.workers, 4))) as pool:
        for start in range(0, len(paths), batch):
            chunk = [(p, a) for p in paths[start:start + batch] for a in ACCEPTS]
            list(pool.map(lambda item: measure_one(*item), chunk))
            if state["tripped"]:
                raise MeasureError(f"breaker: {state['failures']} failures in a row, stopped after {len(results)} answers")
            if latencies and statistics.median(latencies) > args.slow:
                raise MeasureError(f"Next is slow (median {statistics.median(latencies):.2f}s a request, limit {args.slow}s): "
                                   f"stopped after {len(results)} answers")
            latencies.clear()
            tags = []
            for control, _kind in controls:
                tag = mark()
                tags.append(tag)
                try:
                    request(args.next, f"{control}?{MARK}={tag}", strict=False)
                except MeasureError as error:
                    raise MeasureError(f"control request failed: {error}") from error
            if not settle(tags):
                raise MeasureError("router did not log its control requests: is it off, without a table, or logging elsewhere?")
            wrong = [(c_, k) for (c_, k), t in zip(controls, tags) if decided[t].kind != k]
            if wrong:
                raise MeasureError(f"router decided differently for its control requests: {wrong}")
            time.sleep(args.pause)
        time.sleep(args.settle)
        decided.update(decisions_by_mark(tail.read(), run_id))

    differences = []
    for tag, accept, path, nginx, nxt, stored in results:
        router = decided.get(tag, Router("pass", None))
        try:
            why = judge(path, nginx, router, nxt, facts, stored)
        except Exception as error:  # one odd path must not cost the whole run
            errors.append((accept, path, f"cannot judge: {error!r}"))
            continue
        if why:
            differences.append((why, accept, path, nginx, nxt, router))
    return version, span, log_requests, (len(in_log), len(from_inventory), len(from_ledger), len(paths)), results, differences, errors


def sweep(argv):
    ap = argparse.ArgumentParser(prog="compare.py sweep", description="Every known URL through nginx and the router.")
    ap.add_argument("--nginx", default="https://127.0.0.1")
    ap.add_argument("--next", default="http://127.0.0.1:3000")
    ap.add_argument("--stream", default="http://127.0.0.1:8090/routing-stream")
    ap.add_argument("--router-logs", default="/root/.pm2/logs/elc-tem-out*.log")
    ap.add_argument("--access-logs", default="/var/log/nginx/access.log*")
    ap.add_argument("--inventory", help="output of scripts/url-inventory (csv)")
    ap.add_argument("--ledger-json", help="JSON {path: [status, keep_gone]} instead of the database")
    ap.add_argument("--build", default="/var/www/elc-tem")
    ap.add_argument("--live", default="/opt/elc/nginx-live/live.py")
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--limit", type=int, default=0, help="measure only about this many paths")
    ap.add_argument("--batch", type=int, default=200)
    ap.add_argument("--breaker", type=int, default=20, help="stop after this many failures in a row")
    ap.add_argument("--examples", type=int, default=5, help="lines shown for each reason")
    ap.add_argument("--show", default="", help="reasons to show every line of, comma separated")
    ap.add_argument("--slow", type=float, default=2.0, help="stop when the median answer of Next in a batch takes longer (seconds)")
    ap.add_argument("--pause", type=float, default=1.0, help="seconds to rest between batches")
    ap.add_argument("--max-errors", type=int, default=25, help="paths that could not be measured before the run fails")
    ap.add_argument("--min-days", type=int, default=7)
    ap.add_argument("--settle", type=float, default=2.0, help="seconds to wait for the router logs")
    ap.add_argument("--approved", default="", help="reasons the owner has approved, comma separated")
    args = ap.parse_args(argv)
    try:
        version, span, log_requests, counts, results, differences, errors = sweep_measure(args)
    except (MeasureError, OSError) as error:
        print(f"could not measure: {error}")
        return 2
    except (Exception, SystemExit) as error:  # live.query exits on a database error
        print(f"could not measure: {error!r}")
        return 2
    approved = set(filter(None, args.approved.split(","))) - NEVER_APPROVED
    print(f"table version {version}")
    print(f"nginx access log: {span[0]} to {span[1]} ({(span[1] - span[0]).days + 1} days), {log_requests} GET/HEAD requests")
    print(f"paths: {counts[0]} from the log, {counts[1]} from the inventory, {counts[2]} from urls, {counts[3]} in all; "
          f"{len(results)} answers ({', '.join(ACCEPTS)})")
    shown_per_reason = collections.defaultdict(int)
    show_all = set(filter(None, args.show.split(",")))
    for why, accept, path, nginx, nxt, router in differences:
        shown_per_reason[why] += 1
        if shown_per_reason[why] <= args.examples or why in show_all:
            print(f"{why:<20} {accept:<14} {path}  nginx: {nginx[0]}  next: {nxt[0]}  router: {router.kind}")
    print("\ndifferences by reason:")
    for why, count in sorted(collections.Counter(d[0] for d in differences).items()):
        print(f"  {why:<20} {count:>6}  {'approved' if why in approved else 'NOT APPROVED'}")
    live200 = [r for r in results if r[3][0] == 200]
    redirected = [r for r in results if 300 <= r[3][0] < 400]
    gone = [r for r in results if r[3][0] == 410]
    bad = collections.Counter(d[0] for d in differences)
    print(f"\nnginx 200: {len(live200)} answers, changed by the router: {bad['live_broken'] + bad['live_not_200']}")
    print(f"nginx 3xx: {len(redirected)} answers, router differs: {sum(1 for d in differences if 300 <= d[3][0] < 400)}")
    print(f"nginx 410: {len(gone)} answers, without an approved or named reason: {bad['unexplained']}")
    if errors:
        print(f"\ncould not measure {len(errors)} requests, for example:")
        for accept, path, text in errors[:5]:
            print(f"  {accept} {path}  {text}")
    if len(errors) > args.max_errors:
        print(f"more than {args.max_errors} requests could not be measured")
        return 2
    return 1 if any(d[0] in NEVER_APPROVED or d[0] not in approved for d in differences) else 0


def main(argv=None):
    argv = sys.argv[1:] if argv is None else argv
    if argv and argv[0] == "sweep":
        return sweep(argv[1:])
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--nginx", default="https://127.0.0.1")
    ap.add_argument("--next", default="http://127.0.0.1:3000")
    ap.add_argument("--stream", default="http://127.0.0.1:8090/routing-stream")
    ap.add_argument("--log", default="/root/.pm2/logs/elc-tem-out.log")
    ap.add_argument("--map", default="/etc/nginx/conf.d/elc-redirects.conf")
    ap.add_argument("--build", default="/var/www/elc-tem")
    ap.add_argument("--live", default="/opt/elc/nginx-live/live.py")
    ap.add_argument("--sources", help="JSON file instead of the database: {ledger, table}")
    ap.add_argument("--settle", type=float, default=2.0, help="seconds to wait for the log")
    ap.add_argument("--approved", default="", help="reasons the owner has approved, comma separated")
    args = ap.parse_args(argv)
    try:
        version, sources, requests, differences, errors, odd = measure(args)
    except (MeasureError, OSError) as error:
        print(f"could not measure: {error}")
        return 2
    approved = set(filter(None, args.approved.split(",")))
    print(f"table version {version}, {sources} sources, {requests} requests")
    for why, kind, source, nginx, router in differences:
        print(f"{why:<20} {kind:<6} {source}  nginx: {shown(nginx)}  router: {shown((router[0], router[1]))}")
    for kind, source, text in errors:
        print(f"error {kind:<6} {source}  {text}")
    print("\ndifferences by reason:")
    for why, count in sorted(collections.Counter(d[0] for d in differences).items()):
        print(f"  {why:<20} {count:>5}  {'approved' if why in approved else 'NOT APPROVED'}")
    print("odd sources:")
    for name, found in odd.items():
        print(f"  {name:<20} {len(found):>5}  {' '.join(found[:10])}")
    if errors:
        return 2
    return 1 if any(d[0] not in approved for d in differences) else 0


if __name__ == "__main__":
    sys.exit(main())
