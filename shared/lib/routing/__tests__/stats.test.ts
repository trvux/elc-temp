// @vitest-environment node
import { describe, expect, it } from "vitest";
import { createStats } from "../stats";

const HOUR = 3_600_000;
const T0 = Date.UTC(2026, 11, 8, 10, 0, 0);

describe("routing stats", () => {
  it("counts 308, 410, probe 404 and static wins over a row", () => {
    const stats = createStats(T0);
    stats.record("/cu", { decision: 308, target: "/moi" }, false, T0);
    stats.record("/mat", { decision: 410, markdown: false }, false, T0);
    stats.record("/mat", { decision: 410, markdown: false }, false, T0);
    stats.record("/x.php", { decision: 404 }, false, T0);
    stats.record("/gioi-thieu", { decision: "pass", reason: "static" }, true, T0);
    stats.record("/san-pham", { decision: "pass", reason: "static" }, false, T0);
    stats.record("/moi", { decision: "pass", reason: "live" }, false, T0);
    expect(stats.read(T0)).toMatchObject({
      since: new Date(T0).toISOString(),
      redirects: 1,
      gone: 2,
      probes: 1,
      staticWins: 1,
    });
  });

  it("lists the 20 paths answered 410 most in the last 24 hours, most first", () => {
    const stats = createStats(T0);
    for (let i = 0; i < 25; i++) {
      for (let n = 0; n <= i; n++) stats.record(`/p${i}`, { decision: 410, markdown: false }, false, T0);
    }
    const top = stats.read(T0).topGone;
    expect(top).toHaveLength(20);
    expect(top[0]).toEqual({ path: "/p24", count: 25 });
    expect(top[19]).toEqual({ path: "/p5", count: 6 });
  });

  it("forgets 410s older than 24 hours but keeps the totals", () => {
    const stats = createStats(T0);
    stats.record("/cu", { decision: 410, markdown: false }, false, T0);
    stats.record("/vua", { decision: 410, markdown: false }, false, T0 + 23 * HOUR);
    const later = stats.read(T0 + 24 * HOUR);
    expect(later.topGone).toEqual([{ path: "/vua", count: 1 }]);
    expect(later.gone).toBe(2);
  });

  it("adds up one path across hours", () => {
    const stats = createStats(T0);
    stats.record("/mat", { decision: 410, markdown: false }, false, T0);
    stats.record("/mat", { decision: 410, markdown: false }, false, T0 + 5 * HOUR);
    expect(stats.read(T0 + 6 * HOUR).topGone).toEqual([{ path: "/mat", count: 2 }]);
  });

  it("holds a bounded number of distinct paths per hour", () => {
    const stats = createStats(T0);
    for (let i = 0; i < 20_000; i++) stats.record(`/p${i}`, { decision: 410, markdown: false }, false, T0);
    expect(stats.read(T0).gone).toBe(20_000);
    expect(stats.distinctGone()).toBeLessThanOrEqual(5_000);
  });
});
