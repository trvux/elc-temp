#!/usr/bin/env python3
"""Compare every known redirect through nginx and through the Next router (routing step 0.3).

Read-only. Runs on the server:
  ssh vps-elc 'python3 -I - [--approved name,name]' < scripts/routing-compare/compare.py
Exit 0: every difference has an approved reason. 1: some are not approved. 2: could not measure.
"""
import json, re, unicodedata, urllib.parse
from collections import namedtuple

SITE = "https://dienmayelc.com.vn"
OWN_HOSTS = ("dienmayelc.com.vn", "www.dienmayelc.com.vn")
MARK = "elc_cmp"
IMAGE = re.compile(r"\.(svg|png|jpe?g|gif|webp)$", re.I)

# ledger: redirect sources in the database; stream: sources elc-go sends to the router;
# aliases: what live.py adds on its own; static: pages and files of the build.
Facts = namedtuple("Facts", "ledger stream aliases static")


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


def reason(kind, source, nginx, router, facts):
    """None when both decide the same, otherwise the name of why they differ.
    nginx and router are (status, redirect target or None)."""
    theirs, ours = (normal_target(t) if t else None for t in (nginx[1], router[1]))
    if theirs == ours:
        return None
    if theirs and not ours:
        if source in facts.aliases or (kind == "md" and source + ".md" in facts.aliases):
            return "alias_not_in_ledger"
        if IMAGE.search(source):
            return "image_extension"
        if source in facts.ledger and source not in facts.stream:
            return "not_flattened"
    if ours and not theirs:
        if source in facts.static:
            return "static_collision"
        if kind == "md" or source.endswith(".md"):
            return "markdown_twin"
        if kind == "nfc":
            return "nfd_source"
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
