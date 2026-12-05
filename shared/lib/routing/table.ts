// The routing table pushed by elc-go and how a request path is looked up in it.

export type RoutingTable = { version: string; redirects: ReadonlyMap<string, string> };

function decodes(encoded: string): string | null {
  try {
    return decodeURIComponent(encoded);
  } catch {
    return null;
  }
}

// A run of %XX may hold bytes that are not UTF-8: decode what can be, keep the rest as written.
function decodeRun(run: string): string {
  const whole = decodes(run);
  if (whole !== null) return whole;
  let out = "";
  for (let i = 0; i < run.length; ) {
    let length = 3;
    let char: string | null = null;
    // One UTF-8 character is one to four %XX.
    for (; length <= 12 && i + length <= run.length; length += 3) {
      char = decodes(run.slice(i, i + length));
      if (char !== null) break;
    }
    out += char ?? run.slice(i, i + 3);
    i += char === null ? 3 : length;
  }
  return out;
}

const decodeSegment = (segment: string) =>
  segment
    .split(/(%2f)/i)
    .map((part) =>
      /^%2f$/i.test(part) ? "%2F" : part.replace(/(?:%[0-9a-f]{2})+/gi, decodeRun),
    )
    .join("");

/** The one key for table rows and request paths: ADR 0003, point 1. */
export function routeKey(pathname: string): string {
  const key = pathname.split("/").map(decodeSegment).join("/").normalize("NFC");
  return key.replace(/\/+$/, "") || "/";
}

/** Null when `json` is not a routing table. Of two rows with one key, the first wins. */
export function parseTable(json: string): RoutingTable | null {
  let body: { version?: unknown; redirects?: unknown } | null;
  try {
    body = JSON.parse(json);
  } catch {
    return null;
  }
  if (typeof body?.version !== "string" || !Array.isArray(body.redirects)) return null;
  const redirects = new Map<string, string>();
  for (const row of body.redirects) {
    if (typeof row?.from !== "string" || typeof row.to !== "string") return null;
    const key = routeKey(row.from);
    if (!redirects.has(key)) redirects.set(key, row.to);
  }
  return { version: body.version, redirects };
}

const isExternal = (target: string) => target.startsWith("http");

// `/x.md` is the Markdown twin of `/x`, so it goes to the twin of `/x`'s target.
function twinTarget(table: RoutingTable, key: string): string | undefined {
  if (!key.endsWith(".md")) return undefined;
  const base = key.slice(0, -3);
  const target = table.redirects.get(base === "/index" ? "/" : base);
  if (target === undefined || isExternal(target) || /[?#]/.test(target)) return target;
  return target === "/" ? "/index.md" : `${target}.md`;
}

function withQuery(target: string, search: string): string {
  if (search.length < 2) return target;
  const hashAt = target.indexOf("#");
  const head = hashAt === -1 ? target : target.slice(0, hashAt);
  const hash = hashAt === -1 ? "" : target.slice(hashAt);
  return `${head}${head.includes("?") ? "&" : "?"}${search.slice(1)}${hash}`;
}

/** Where a request would be redirected, query included, or null. */
export function matchRedirect(table: RoutingTable, pathname: string, search: string): string | null {
  const key = routeKey(pathname);
  const target = table.redirects.get(key) ?? twinTarget(table, key);
  if (target === undefined) return null;
  // An NFD source pointing at its NFC spelling is one key: redirecting would loop.
  if (!isExternal(target) && routeKey(target.split(/[?#]/)[0]) === key) return null;
  return withQuery(target, search);
}
