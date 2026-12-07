// What /admin/routing shows (elc-temp#67): read from the same table, build and counts the Proxy uses.
import type { RoutingStatus } from "./client";
import { explain, hiddenRows, unreachedRows, type Explanation, type Row } from "./explain";
import type { StaticRoutes } from "./static-routes";
import type { Stats, StatsView } from "./stats";
import type { RoutingTable } from "./table";

export type RoutingOverview = {
  mode: string;
  /** Why the router decides nothing, if it does not. */
  problem: string | null;
  version: string | null;
  loadedAt: string | null;
  from: RoutingStatus["from"];
  rejection: RoutingStatus["rejection"];
  counts: { live: number; redirect: number; gone: number } | null;
  stats: StatsView;
  hidden: Row[];
  unreached: Row[];
  check: { input: string; result: Explanation } | { input: string; error: string } | null;
};

/** Admins and super admins only: a plain "user" account does not see the router. */
export const canSeeRouting = (role: string) => role === "admin" || role === "super_admin";

function problemOf(mode: string, table: RoutingTable | null, statics: StaticRoutes | null): string | null {
  if (mode === "off") return "ROUTING=off: router tắt, không quyết, không đếm.";
  if (!statics) return "Không đọc được bản build: router cho mọi request đi tiếp.";
  if (!process.env.GO_API_URL) return "Thiếu GO_API_URL: router không nối Go, cho mọi request đi tiếp.";
  if (!table) return "Chưa có bảng (Go chưa gửi, không có bản lưu đĩa): router cho mọi request đi tiếp.";
  return null;
}

export function routingOverview({
  mode,
  table,
  statics,
  status,
  stats,
  check,
}: {
  mode: string;
  table: RoutingTable | null;
  statics: StaticRoutes | null;
  status: RoutingStatus | null;
  stats: Stats;
  check: string | null;
}): RoutingOverview {
  let checked: RoutingOverview["check"] = null;
  if (check !== null) {
    if (!table || !statics) checked = { input: check, error: "Chưa có bảng hoặc bản build: không kiểm được." };
    else {
      try {
        checked = { input: check, result: explain(table, statics, check) };
      } catch (error) {
        checked = { input: check, error: `Không đọc được đường dẫn: ${(error as Error).message}` };
      }
    }
  }
  return {
    mode,
    problem: problemOf(mode, table, statics),
    version: table?.version ?? null,
    loadedAt: status?.loadedAt ?? null,
    from: status?.from ?? null,
    rejection: status?.rejection ?? null,
    counts: table ? { live: table.live.size, redirect: table.redirects.size, gone: table.gone.size } : null,
    stats: stats.read(),
    hidden: table && statics ? hiddenRows(table, statics) : [],
    unreached: table ? unreachedRows(table) : [],
    check: checked,
  };
}
