// @vitest-environment node
import { describe, expect, it } from "vitest";
import { canSeeRouting, routingOverview } from "../overview";
import { buildStaticRoutes } from "../static-routes";
import { createStats } from "../stats";
import { parseTable } from "../table";

const statics = buildStaticRoutes(["/", "/gioi-thieu"], []);
const parsed = parseTable(
  JSON.stringify({
    version: "abc123",
    redirects: [{ from: "/cu", to: "/moi" }],
    live: ["/moi", "/gioi-thieu", "/images/x"],
    gone: ["/mat"],
  }),
);
if ("error" in parsed) throw new Error(parsed.error);
const status = { loadedAt: "2026-12-08T01:00:00.000Z", from: "stream" as const, rejection: null };

describe("routingOverview", () => {
  it("shows the running version, when it loaded and the row counts", () => {
    const view = routingOverview({ mode: "on", table: parsed.table, statics, status, stats: createStats(0), check: null });
    expect(view).toMatchObject({
      mode: "on",
      version: "abc123",
      loadedAt: "2026-12-08T01:00:00.000Z",
      from: "stream",
      counts: { live: 3, redirect: 1, gone: 1 },
      hidden: [{ key: "/gioi-thieu", list: "live" }],
      unreached: [{ key: "/images/x", list: "live" }],
      check: null,
    });
  });

  it("checks a path on the same table", () => {
    const view = routingOverview({ mode: "enforce", table: parsed.table, statics, status, stats: createStats(0), check: "/cu" });
    expect(view.check).toMatchObject({ result: { verdict: { decision: 308, target: "/moi" } } });
  });

  it("reports a path it cannot read instead of throwing", () => {
    const view = routingOverview({ mode: "on", table: parsed.table, statics, status, stats: createStats(0), check: "https://" });
    expect(view.check).toMatchObject({ error: expect.any(String) });
  });

  it("still answers without a table or a build, and says why", () => {
    const view = routingOverview({ mode: "on", table: null, statics: null, status: null, stats: createStats(0), check: "/cu" });
    expect(view.version).toBeNull();
    expect(view.problem).toBeTruthy();
    expect(view.check).toMatchObject({ error: expect.any(String) });
  });

  it("says when the router is off", () => {
    const view = routingOverview({ mode: "off", table: null, statics, status: null, stats: createStats(0), check: null });
    expect(view.problem).toContain("ROUTING=off");
  });
});

describe("who sees /admin/routing", () => {
  it("only admins", () => {
    expect(canSeeRouting("admin")).toBe(true);
    expect(canSeeRouting("super_admin")).toBe(true);
    expect(canSeeRouting("user")).toBe(false);
    expect(canSeeRouting("member")).toBe(false);
  });
});
