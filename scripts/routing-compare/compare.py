#!/usr/bin/env python3
"""Compare every known redirect through nginx and through the Next router (routing step 0.3).

Read-only. Runs on the server:
  ssh vps-elc 'python3 -I - [--approved name,name]' < scripts/routing-compare/compare.py
Exit 0: every difference has an approved reason. 1: some are not approved. 2: could not measure.
"""
import argparse, collections, csv, datetime, http.client, importlib.util, io, json, os, re, socket, ssl, sys, time, unicodedata
import urllib.parse, urllib.request, uuid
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


def route_key(path):
    """The router's key for a path (shared/lib/routing/table.ts): decoded except %2F, NFC, no trailing slash."""
    pieces = re.split(r"(%2[fF])", path)
    try:
        key = "".join("%2F" if p.upper() == "%2F" else urllib.parse.unquote(p, errors="strict") for p in pieces)
    except UnicodeDecodeError:
        key = path
    return nfc(key).rstrip("/") or "/"


def page_key(key):
    """`/x.md` is the Markdown twin of `/x`."""
    if key.endswith(".md") and key != "/.md":
        base = key[:-3]
        return "/" if base == "/index" else base
    return key


def has_upper(path):
    """nginx's $elc_upper (elc-normalize.conf), tried on the decoded path as nginx's $uri is."""
    try:
        decoded = urllib.parse.unquote(path, errors="strict")
    except UnicodeDecodeError:
        decoded = path
    return bool(re.match(r"/[^/]*[A-Z]", decoded) or re.match(r"/(san-pham|tin-tuc|du-an|dich-vu|thong-tin)/.*[A-Z]", decoded))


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
    if router.kind != "308" and same:
        return None
    if 300 <= status < 400 or router.kind == "308":
        kind = "md" if key.endswith(".md") else "stored"
        return reason(kind, path, nginx, (next_status, router.target if router.kind == "308" else None), facts, stored)
    if router.kind == "404":
        return "probe_pattern" if status == 410 else "unexplained"
    if next_status >= 500:
        return "server_error"
    if status == 410:
        if next_status == 404 and has_upper(path):
            return "uppercase"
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


def request(base, path):
    """(status, Location or None), without following."""
    parts = urllib.parse.urlsplit(base)
    cls = LoopbackTLS if parts.scheme == "https" else http.client.HTTPConnection
    conn = cls(parts.hostname, parts.port, timeout=30)
    try:
        conn.request("GET", path, headers={"Host": OWN_HOSTS[0], "User-Agent": "elc-routing-compare"})
        response = conn.getresponse()
        response.read()
        location = response.getheader("Location")
        if location:  # header bytes arrive as latin-1
            location = location.encode("latin-1").decode("utf-8", "replace")
        status = response.status
    except (OSError, http.client.HTTPException) as error:
        raise MeasureError(f"{base}{path}: {error}") from error
    finally:
        conn.close()
    if status >= 500:
        raise MeasureError(f"{base}{path}: status {status}")
    return status, location


def ask(base, path):
    """One request, following only the removal of a trailing slash (nginx and Next both do it first)."""
    status, location = request(base, path)
    bare, _, query = path.partition("?")
    if location and bare.endswith("/"):
        to = urllib.parse.urlsplit(location)
        if urllib.parse.unquote(to.path) == urllib.parse.unquote(bare.rstrip("/")):
            path = bare.rstrip("/") + ("?" + query if query else "")
            status, location = request(base, path)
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


def main(argv=None):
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
