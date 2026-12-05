#!/usr/bin/env python3
"""Read-only inventory of every URL the site knows about, and what it answers today.

  python3 scripts/url-inventory/inventory.py run --out /tmp/urls.csv [--gsc gsc-pages.json]
  python3 scripts/url-inventory/inventory.py diff old.csv new.csv

Reads the database over SSH (SELECT only), the sitemap, next.config.ts and shared/redirects-map.json,
then sends HEAD requests. Writes nothing but the output file.
"""
import argparse, csv, importlib.util, io, json, re, subprocess, sys, time
import urllib.error, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SITE = "https://dienmayelc.com.vn"
FIELDS = ["url", "db_status", "entity", "code", "location", "in_sitemap", "sources", "flags"]

# Same table -> URL prefix mapping nginx is built from, so the two cannot drift apart.
_spec = importlib.util.spec_from_file_location("live", ROOT / "scripts/nginx-live/live.py")
live = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(live)


def to_path(url):
    if url.startswith("http"):
        parts = urllib.parse.urlsplit(url)
        if parts.netloc not in ("dienmayelc.com.vn", "www.dienmayelc.com.vn"):
            return url
        url = parts.path or "/"
    return urllib.parse.unquote(url.split("#")[0].split("?")[0]) or "/"


def clean(url):
    return to_path(url).rstrip("/") or "/"


def collect(content, redirects, code_samples, sitemap, next_rules, map_rules, gsc):
    """content: (table, slug, deleted, unpublished); redirects: (from, to, active)."""
    known = {}

    def row(url):
        return known.setdefault(url, {"url": url, "db_status": "none", "entity": set(), "sources": set(),
                                      "in_sitemap": False, "code_target": ""})

    rank = {"none": 0, "redirect": 1, "deleted": 2, "unpublished": 3, "live": 4}

    def status(r, value):
        if rank[value] > rank[r["db_status"]]:
            r["db_status"] = value

    for table, slug, deleted, unpublished in content:
        if not slug:
            continue
        r = row(live.PREFIX[table] + slug)
        r["sources"].add("db")
        r["entity"].add(table)
        status(r, "deleted" if deleted else "unpublished" if unpublished else "live")
    for source, _target, active in redirects:
        r = row(clean(source))
        r["sources"].add("redirects" if active else "redirects-off")
        if active:
            status(r, "redirect")
    for url in sitemap:
        r = row(clean(url))
        r["in_sitemap"] = True
        r["sources"].add("sitemap")
    for name, rules in (("next.config", next_rules), ("redirects-map", map_rules)):
        for source, target in rules:
            r = row(clean(source))
            r["sources"].add(name)
            r["code_target"] = r["code_target"] or clean(target)
    for url in gsc:
        row(clean(url))["sources"].add("gsc")
    for url in code_samples:  # kept verbatim: the trailing slash or upper case is the point
        row(url)["sources"].add("sample")
    return known


def classify(known, probe):
    cache = {}

    def get(url):
        if url not in cache:
            cache[url] = probe(url)
        return cache[url]

    out = []
    for url, r in sorted(known.items()):
        code, location = get(url)
        flags = []
        status = r["db_status"]
        if status == "live" and code != "200":
            flags.append("live-not-200")
        if r["in_sitemap"] and code != "200":
            flags.append("sitemap-not-200")
        if status in ("deleted", "unpublished") and "redirects" not in r["sources"]:
            flags.append("undecided")
        if code in ("301", "308") and not location.startswith("http") and get(clean(location))[0] != "200":
            flags.append("redirect-to-not-200")
        target = r["code_target"]
        if code == "410" and target and not target.startswith("http") and get(target)[0] == "200":
            flags.append("code-rule-blocked")
        if status == "none" and "gsc" in r["sources"] and code != "200":
            flags.append("unknown-to-db")
        if code in ("ERR", "429") or code.startswith("5"):
            flags.append("probe-failed")
        out.append({"url": url, "db_status": status, "entity": " ".join(sorted(r["entity"])), "code": code,
                    "location": location, "in_sitemap": "yes" if r["in_sitemap"] else "",
                    "sources": " ".join(sorted(r["sources"])), "flags": " ".join(flags)})
    return out


def diff(old, new):
    key = lambda r: (r["db_status"], r["code"], r["location"])
    a, b = {r["url"]: r for r in old}, {r["url"]: r for r in new}
    lines = []
    for url in sorted(set(a) | set(b)):
        if url not in b:
            lines.append(f"- {url} {' '.join(key(a[url]))}")
        elif url not in a:
            lines.append(f"+ {url} {' '.join(key(b[url]))}")
        elif key(a[url]) != key(b[url]):
            lines.append(f"~ {url} {' '.join(key(a[url]))} => {' '.join(key(b[url]))}")
    return lines


def psql(host, query):
    cmd = ["ssh", host, 'docker exec -i elc-postgres sh -c \'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" '
                        "-v ON_ERROR_STOP=1 -At'"]
    sql = f"set default_transaction_read_only = on;\ncopy ({query}) to stdout with csv;\n"
    r = subprocess.run(cmd, input=sql, capture_output=True, text=True, timeout=120)
    if r.returncode:
        sys.exit("db query failed: " + r.stderr.strip())
    return [row for row in csv.reader(io.StringIO(r.stdout)) if row != ["SET"]]


def content_query():
    parts = []
    for table in live.PREFIX:
        unpublished = "false"
        if table in live.PUBLISHED:
            unpublished = "is_published is false"
        if table == "products":
            unpublished = "status <> 'published'"
        parts.append(f"select '{table}', slug, deleted_at is not null, {unpublished} from {table}")
    return " union all ".join(parts)


class NoFollow(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


OPENER = urllib.request.build_opener(NoFollow)
HEADERS = {"User-Agent": "url-inventory"}


def head(url):
    full = url if url.startswith("http") else SITE + urllib.parse.quote(url, safe="/-._~!$&'()*+,;=:@")
    code, location = "ERR", ""
    for attempt in range(3):
        try:
            with OPENER.open(urllib.request.Request(full, method="HEAD", headers=HEADERS), timeout=30) as res:
                return str(res.status), ""
        except urllib.error.HTTPError as e:
            code, location = str(e.code), e.headers.get("Location", "")
            if e.code < 500 and e.code != 429:
                return code, to_path(location) if location else ""
        except OSError:
            code, location = "ERR", ""
        time.sleep(2 * (attempt + 1))
    return code, location


def sitemap_paths():
    def locs(url):
        with urllib.request.urlopen(urllib.request.Request(url, headers=HEADERS), timeout=60) as res:
            return re.findall(r"<loc>\s*([^<\s]+)", res.read().decode())

    found = set()
    for url in locs(SITE + "/sitemap.xml"):
        found.update(map(to_path, locs(url)) if url.endswith(".xml") else [to_path(url)])
    if not found:
        sys.exit("sitemap is empty, refusing to write a misleading inventory")
    return found


def samples(content):
    """Edge shapes derived from one live product, so the rules that match by shape are exercised."""
    slug = min(s for t, s, deleted, unpub in content if t == "products" and not deleted and not unpub)
    page = "/san-pham/" + slug
    return [page + "/", page + ".md", page + "/feed", page + ".html", "/san-pham/" + slug.upper(),
            "/san-pham/x/" + slug, "/chi-nhanh/khong-co-that", "/khong-co-that", "/khong-co-that.md"]


def run(args):
    flag = lambda v: v == "t"
    content = [(t, s, flag(d), flag(u)) for t, s, d, u in psql(args.ssh, content_query())]
    redirects = [(a, b, flag(on)) for a, b, on in
                 psql(args.ssh, "select from_path, to_path, is_active from redirects")]
    config = (ROOT / "next.config.ts").read_text()
    next_rules = [(a, b) for a, b in re.findall(r'source:\s*"([^"]+)",\s*destination:\s*"([^"]+)"', config)
                  if ":" not in a and "*" not in a]
    map_rules = [(a, b) for a, b in json.loads((ROOT / "shared/redirects-map.json").read_text()).items()
                 if a != "/$" and not a.startswith("/cdn-cgi")]
    gsc = set()
    if args.gsc:  # Search Console "searchanalytics" rows grouped by page
        gsc = {to_path(r["keys"][0]) for r in json.loads(Path(args.gsc).read_text())}
        gsc = {p for p in gsc if p.startswith("/")}
    known = collect(content, redirects, samples(content), sitemap_paths(), next_rules, map_rules, gsc)

    # Probe sources and redirect/code targets up front so the slow part runs in parallel.
    wanted = set(known) | {clean(r["code_target"]) for r in known.values() if r["code_target"]}
    wanted |= {clean(b) for _, b, _ in redirects}
    with ThreadPoolExecutor(max_workers=args.workers) as pool:
        probed = dict(zip(sorted(wanted), pool.map(head, sorted(wanted))))
    rows = classify(known, lambda u: probed.get(u) or probed.setdefault(u, head(u)))

    with open(args.out, "w", newline="") as f:
        writer = csv.DictWriter(f, FIELDS)
        writer.writeheader()
        writer.writerows(rows)
    counts = {}
    for r in rows:
        for name in r["flags"].split():
            counts[name] = counts.get(name, 0) + 1
    print(f"{len(rows)} urls -> {args.out}")
    for name, n in sorted(counts.items()):
        print(f"  {name}: {n}")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("run")
    r.add_argument("--out", required=True)
    r.add_argument("--gsc", help="JSON list of Search Console rows (keys[0] = page URL)")
    r.add_argument("--ssh", default="vps-elc")
    r.add_argument("--workers", type=int, default=3)
    d = sub.add_parser("diff")
    d.add_argument("old")
    d.add_argument("new")
    args = ap.parse_args()
    if args.cmd == "run":
        return run(args)
    lines = diff(list(csv.DictReader(open(args.old))), list(csv.DictReader(open(args.new))))
    print("\n".join(lines) or "no changes")
    sys.exit(1 if lines else 0)


if __name__ == "__main__":
    main()
