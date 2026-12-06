// The routing table pushed by elc-go and how a request path is looked up in it.

export type RoutingTable = {
  version: string;
  redirects: ReadonlyMap<string, string>;
  live: ReadonlySet<string>;
  gone: ReadonlySet<string>;
};

/** `conflicts` are keys found in more than one list; only the first list's row was kept. */
export type ParseResult = { table: RoutingTable; conflicts: string[] } | { error: string };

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

export const isExternal = (target: string) => /^https?:\/\//i.test(target);

// Two spellings of one target in the site are the same target; another site's URL is compared as written.
function targetKey(target: string): string {
  if (isExternal(target)) return target;
  const path = target.split(/[?#]/)[0];
  return routeKey(path) + target.slice(path.length);
}

const isPaths = (list: unknown): list is string[] =>
  Array.isArray(list) && list.every((path) => typeof path === "string");

/** Reads one table event. Rows sharing a key follow ADR 0003, "Sửa đổi: đường dẫn trùng". */
export function parseTable(json: string): ParseResult {
  let body: { version?: unknown; redirects?: unknown; live?: unknown; gone?: unknown } | null;
  try {
    body = JSON.parse(json);
  } catch {
    return { error: "not JSON" };
  }
  const { version, redirects: rows, live: liveRows, gone: goneRows } = body ?? {};
  if (typeof version !== "string" || !Array.isArray(rows) || !isPaths(liveRows) || !isPaths(goneRows)) {
    return { error: "missing or wrong version, redirects, live or gone" };
  }
  const conflicts = new Set<string>();
  const live = new Set(liveRows.map(routeKey));
  const redirects = new Map<string, string>();
  for (const row of rows) {
    if (typeof row?.from !== "string" || typeof row.to !== "string") return { error: "wrong redirect row" };
    const key = routeKey(row.from);
    if (live.has(key)) {
      conflicts.add(key);
      continue;
    }
    const first = redirects.get(key);
    if (first === undefined) redirects.set(key, row.to);
    else if (targetKey(first) !== targetKey(row.to)) return { error: `two redirect targets for ${key}` };
  }
  const gone = new Set<string>();
  for (const key of goneRows.map(routeKey)) {
    if (live.has(key) || redirects.has(key)) conflicts.add(key);
    else gone.add(key);
  }
  return { table: { version, redirects, live, gone }, conflicts: [...conflicts] };
}

// `/x.md` is the Markdown twin of `/x`, so it goes to the twin of `/x`'s target.
function twinTarget(table: RoutingTable, key: string): string | undefined {
  if (!key.endsWith(".md")) return undefined;
  const base = key.slice(0, -3);
  const target = table.redirects.get(base === "/index" ? "/" : base);
  if (target === undefined || isExternal(target) || /[?#]/.test(target)) return target;
  return target === "/" ? "/index.md" : `${target}.md`;
}

export function withQuery(target: string, search: string): string {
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
