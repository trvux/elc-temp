// What the router answers for one request: 03-thiet-ke.md, "Quyết định cho một request".
import { prefersMarkdown } from "@/shared/lib/agent-markdown/negotiate";
import type { StaticRoutes } from "./static-routes";
import { isExternal, routeKey, withQuery, type RoutingTable } from "./table";

export type Verdict =
  | { decision: 308; target: string }
  | { decision: 410; markdown: boolean }
  | { decision: 404 }
  | { decision: "pass"; reason: "static" | "live" | "unknown" }
  | { decision: "pass"; reason: "target-not-found"; wanted: string };

// `/x.md` is the Markdown twin of `/x`.
export function basePage(key: string): string | null {
  if (!key.endsWith(".md") || key === "/.md") return null;
  const base = key.slice(0, -3);
  return base === "/index" ? "/" : base;
}

const twin = (target: string) => {
  if (isExternal(target) || /[?#]/.test(target)) return target;
  return target === "/" ? "/index.md" : `${target}.md`;
};

// Scanners' paths: answered without rendering a page, and only after the table (ADR 0003).
export const isProbe = (key: string): boolean => {
  const path = key.toLowerCase();
  if (path.startsWith("/.well-known/")) return false;
  return /\.(?:php|env)$/.test(path) || path.includes("/.git/") || path.startsWith("/wp-");
};

export const inTable = (table: RoutingTable, key: string) =>
  table.live.has(key) || table.redirects.has(key) || table.gone.has(key);

/** The row a request key is looked up under: a twin without a row of its own follows its page's row. */
export function rowOf(table: RoutingTable, key: string): string {
  const base = basePage(key);
  return base !== null && !inTable(table, key) ? base : key;
}

// A redirect is only worth sending to somewhere that answers.
function reaches(table: RoutingTable, statics: StaticRoutes, target: string): boolean {
  if (isExternal(target)) return true;
  const key = routeKey(target.split(/[?#]/)[0]);
  const page = basePage(key) ?? key;
  return table.live.has(page) || statics.has(page);
}

export function decide(
  table: RoutingTable,
  statics: StaticRoutes,
  pathname: string,
  search: string,
  accept: string | null,
): Verdict {
  const key = routeKey(pathname);
  const base = basePage(key);
  if (statics.has(key) || (base !== null && statics.has(base))) return { decision: "pass", reason: "static" };

  const row = rowOf(table, key);
  if (table.live.has(row)) return { decision: "pass", reason: "live" };
  const target = table.redirects.get(row);
  if (target !== undefined) {
    if (!reaches(table, statics, target)) return { decision: "pass", reason: "target-not-found", wanted: target };
    return { decision: 308, target: withQuery(row === key ? target : twin(target), search) };
  }
  if (table.gone.has(row)) return { decision: 410, markdown: base !== null || prefersMarkdown(accept) };
  if (isProbe(key)) return { decision: 404 };
  return { decision: "pass", reason: "unknown" };
}

/** Redirect sources and gone rows that a static route hides. */
export function shadowed(table: RoutingTable, statics: StaticRoutes): string[] {
  return [...table.redirects.keys(), ...table.gone].filter((key) => statics.has(key));
}
