// The URL check of /admin/routing: what the Proxy decides for one path, and why (elc-temp#67).
// It calls the Proxy's own decide() on the table the Proxy holds: never a second copy of the rules.
import { basePage, decide, inTable, rowOf, type Verdict } from "./decide";
import type { StaticRoutes } from "./static-routes";
import { routeKey, type RoutingTable } from "./table";

export type RowList = "live" | "redirect" | "gone";
export type Row = { key: string; list: RowList; target?: string };

export type Explanation = {
  /** The path as the Proxy sees it. */
  path: string;
  version: string;
  verdict: Verdict;
  /** The row the decision used; null when no row has the path. */
  row: Row | null;
  /** The matcher of proxy.ts skips the path: the Proxy never runs for it. */
  skipped: boolean;
  reason: string;
};

/** Paths the matcher in proxy.ts leaves out. A test holds this list to the one written there. */
export const MATCHER_SKIPS = ["/_next/", "/images/", "/logo/", "/brands/", "/fonts/", "/api/inquiries/files"] as const;

export const skippedByMatcher = (path: string) => MATCHER_SKIPS.some((prefix) => path.startsWith(prefix));

function rowFor(table: RoutingTable, key: string): Row | null {
  if (table.live.has(key)) return { key, list: "live" };
  const target = table.redirects.get(key);
  if (target !== undefined) return { key, list: "redirect", target };
  if (table.gone.has(key)) return { key, list: "gone" };
  return null;
}

/** A full URL, a path, or a path without its leading slash. Throws for anything else. */
function parse(input: string): URL {
  const text = input.trim();
  if (!text) throw new Error("Chưa nhập đường dẫn");
  if (/^https?:\/\//i.test(text)) return new URL(text);
  // Joined as text, not resolved: "//cu" is the path //cu here, as in a request, never a host.
  return new URL(`http://elc.invalid${text.startsWith("/") ? text : `/${text}`}`);
}

function reasonOf(verdict: Verdict, row: Row | null): string {
  switch (verdict.decision) {
    case 308:
      return `Dòng redirect ${row?.key} trỏ tới ${row?.target}: trả 308 tới ${verdict.target}.`;
    case 410:
      return `Dòng gone ${row?.key}: trả 410${verdict.markdown ? " bằng Markdown" : ""}.`;
    case 404:
      return "Không có dòng, đường giống dò quét: trả 404 ngay, không dựng trang (ADR 0003).";
  }
  switch (verdict.reason) {
    case "static":
      return row
        ? `Trang của code thắng: dòng ${row.list} ${row.key} bị che, không bao giờ được dùng.`
        : "Đường này thuộc route của code (trang, API hay tệp trong public): bảng không xét.";
    case "live":
      return `Dòng live ${row?.key}: cho đi tiếp, Next dựng trang.`;
    case "target-not-found":
      return `Dòng redirect ${row?.key} trỏ tới ${verdict.wanted}, nhưng đích không có trong bảng hay route của code: không redirect, cho đi tiếp.`;
    case "unknown":
      return "Không có dòng nào trong bảng: Next quyết (trang có thật thì 200, không thì 404).";
  }
}

export function explain(
  table: RoutingTable,
  statics: StaticRoutes,
  input: string,
  accept: string | null = null,
): Explanation {
  const url = parse(input);
  const verdict = decide(table, statics, url.pathname, url.search, accept);
  const row = rowFor(table, rowOf(table, routeKey(url.pathname)));
  const skipped = skippedByMatcher(url.pathname);
  const reason = skipped
    ? "Proxy không chạy cho đường này (matcher của proxy.ts bỏ qua): bảng không được xét, Next hay tệp tĩnh trả lời thẳng."
    : url.pathname.startsWith("/agent-md/")
      ? "/agent-md/ là đường nội bộ của bản Markdown: bảng không xét, khách gõ thẳng thì Proxy trả 404 (enforce)."
      : reasonOf(verdict, row);
  return { path: url.pathname, version: table.version, verdict, row, skipped, reason };
}

/** True when a request for `pathname` would find a row: a static route that answers it hides that row. */
export const hasRow = (table: RoutingTable, pathname: string) => inTable(table, rowOf(table, routeKey(pathname)));

function rows(table: RoutingTable): Row[] {
  return [
    ...[...table.live].map((key): Row => ({ key, list: "live" })),
    ...[...table.redirects].map(([key, target]): Row => ({ key, list: "redirect", target })),
    ...[...table.gone].map((key): Row => ({ key, list: "gone" })),
  ];
}

const bare = ({ key, list }: Row): Row => ({ key, list });

/** Rows a static route hides, live rows (pages, products...) included. */
export const hiddenRows = (table: RoutingTable, statics: StaticRoutes): Row[] =>
  rows(table)
    .filter((row) => {
      const base = basePage(row.key);
      return statics.has(row.key) || (base !== null && statics.has(base));
    })
    .map(bare);

/** Rows the Proxy never sees because its matcher skips them. */
export const unreachedRows = (table: RoutingTable): Row[] =>
  rows(table).filter((row) => skippedByMatcher(row.key)).map(bare);
