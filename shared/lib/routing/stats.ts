// Counts of what the router decided, for /admin/routing (elc-temp#67). In memory, per process:
// a restart starts them again at zero (accepted in #67). Production runs one forked process.
import type { Verdict } from "./decide";

const HOUR = 3_600_000;
const HOURS = 24;
// One hour holds at most this many distinct 410 paths; a scan past it still counts in the totals.
const PATHS_PER_HOUR = 5_000;
const TOP = 20;

export type StatsView = {
  since: string;
  redirects: number;
  gone: number;
  probes: number;
  /** A static route answered a path that has a row: the row never shows. */
  staticWins: number;
  /** The paths answered 410 most in the last 24 hours. */
  topGone: { path: string; count: number }[];
};

export type Stats = {
  record(path: string, verdict: Verdict, hasRow: boolean, at?: number): void;
  read(at?: number): StatsView;
  distinctGone(): number;
};

export function createStats(start = Date.now()): Stats {
  const totals = { redirects: 0, gone: 0, probes: 0, staticWins: 0 };
  const hours = new Map<number, Map<string, number>>();

  const forget = (hour: number) => {
    for (const key of hours.keys()) if (key <= hour - HOURS) hours.delete(key);
  };

  return {
    record(path, verdict, hasRow, at = Date.now()) {
      if (verdict.decision === 308) totals.redirects++;
      else if (verdict.decision === 404) totals.probes++;
      else if (verdict.decision === "pass") {
        if (verdict.reason === "static" && hasRow) totals.staticWins++;
      } else {
        totals.gone++;
        const hour = Math.floor(at / HOUR);
        forget(hour);
        let counts = hours.get(hour);
        if (!counts) hours.set(hour, (counts = new Map()));
        const count = counts.get(path);
        if (count !== undefined) counts.set(path, count + 1);
        else if (counts.size < PATHS_PER_HOUR) counts.set(path, 1);
      }
    },
    read(at = Date.now()) {
      const hour = Math.floor(at / HOUR);
      forget(hour);
      const sums = new Map<string, number>();
      for (const counts of hours.values()) {
        for (const [path, count] of counts) sums.set(path, (sums.get(path) ?? 0) + count);
      }
      const topGone = [...sums]
        .map(([path, count]) => ({ path, count }))
        .sort((a, b) => b.count - a.count || a.path.localeCompare(b.path))
        .slice(0, TOP);
      return { since: new Date(start).toISOString(), ...totals, topGone };
    },
    distinctGone: () => [...hours.values()].reduce((sum, counts) => sum + counts.size, 0),
  };
}

const holder = globalThis as { __elcRoutingStats?: Stats };

/** The one set of counts per process, shared by Proxy and the admin page through globalThis (see start.ts). */
export function routingStats(): Stats {
  return (holder.__elcRoutingStats ??= createStats());
}
