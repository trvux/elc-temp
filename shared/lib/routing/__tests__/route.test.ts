// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildStaticRoutes } from "../static-routes";
import { parseTable, type RoutingTable } from "../table";

const startRoutingClient = vi.fn();
vi.mock("../client", () => ({ startRoutingClient: (o: unknown) => startRoutingClient(o) }));
const loadStaticRoutes = vi.fn();
vi.mock("../static-routes", async (original) => ({
  ...(await original<typeof import("../static-routes")>()),
  loadStaticRoutes: (root: string) => loadStaticRoutes(root),
}));

import { badEncoding, routeRequest, routeWithNote } from "../route";
import { routingStats } from "../stats";

const parsed = parseTable(
  JSON.stringify({
    version: "v1",
    redirects: [{ from: "/cu", to: "/moi" }, { from: "/hong", to: "/khong-co" }],
    live: ["/moi"],
    gone: ["/mat", "/co-san"],
  }),
) as { table: RoutingTable; conflicts: string[] };

const request = (path: string, headers: Record<string, string> = {}) =>
  new NextRequest(`http://localhost${path}`, { headers });
let log: ReturnType<typeof vi.spyOn>;
let warn: ReturnType<typeof vi.spyOn>;
const lines = () => log.mock.calls.map((call: unknown[]) => JSON.parse(String(call[0])));

beforeEach(() => {
  vi.stubEnv("GO_API_URL", "http://api:8090/");
  vi.stubEnv("NODE_APP_INSTANCE", "1");
  vi.stubEnv("ROUTING", "");
  vi.stubEnv("ROUTING_SNAPSHOT", "");
  const holder = globalThis as { __elcRouting?: unknown; __elcStatics?: unknown; __elcRoutingStats?: unknown };
  delete holder.__elcRouting;
  delete holder.__elcStatics;
  delete holder.__elcRoutingStats;
  startRoutingClient.mockReset().mockReturnValue({ table: () => parsed.table, stop() {} });
  loadStaticRoutes.mockReset().mockReturnValue(buildStaticRoutes(["/co-san"], []));
  log = vi.spyOn(console, "log").mockImplementation(() => {});
  warn = vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("routeRequest, log only", () => {
  it("answers nothing and logs one line per decision", () => {
    for (const url of ["/cu?gclid=1", "/mat", "/x.php", "/hong"]) expect(routeRequest(request(url)), url).toBeNull();
    const [moved, gone, probe, lost] = lines().map(({ time, ...rest }: { time: string }) => {
      expect(new Date(time).toISOString()).toBe(time);
      return rest;
    });
    const common = { version: "v1", instance: `1:${process.pid}`, dryRun: true };
    expect(moved).toEqual({ path: "/cu", decision: 308, rule: "redirect", target: "/moi?gclid=1", ...common });
    expect(gone).toEqual({ path: "/mat", decision: 410, rule: "gone", ...common });
    expect(probe).toEqual({ path: "/x.php", decision: 404, rule: "probe", ...common });
    expect(lost).toEqual({
      path: "/hong",
      decision: "pass",
      rule: "target-not-found",
      reason: "target-not-found",
      wanted: "/khong-co",
      ...common,
    });
  });

  it("logs nothing for a path it lets through", () => {
    for (const url of ["/moi", "/la", "/co-san"]) routeRequest(request(url));
    expect(log).not.toHaveBeenCalled();
  });

  it("treats any other value of ROUTING as log only", () => {
    vi.stubEnv("ROUTING", "on");
    expect(routeRequest(request("/cu"))).toBeNull();
    expect(lines()[0].dryRun).toBe(true);
  });

  it("opens one client and reads the build once", () => {
    vi.stubEnv("ROUTING_SNAPSHOT", "/tmp/t.json");
    routeRequest(request("/cu"));
    routeRequest(request("/cu"));
    expect(loadStaticRoutes).toHaveBeenCalledTimes(1);
    expect(startRoutingClient).toHaveBeenCalledTimes(1);
    expect(startRoutingClient.mock.calls[0][0]).toMatchObject({
      url: "http://api:8090/routing-stream",
      snapshot: "/tmp/t.json",
    });
  });

  it("reports hidden rows and conflicts when a table arrives", () => {
    routeRequest(request("/cu"));
    startRoutingClient.mock.calls[0][0].onTable(parsed.table, ["/trung"]);
    const said = warn.mock.calls.join("\n");
    expect(said).toContain("/trung");
    expect(said).toContain("/co-san");
  });

  it("does nothing, and says so once, when the build cannot be read", () => {
    loadStaticRoutes.mockReturnValue(null);
    vi.stubEnv("ROUTING", "enforce");
    expect(routeRequest(request("/cu"))).toBeNull();
    expect(routeRequest(request("/mat"))).toBeNull();
    expect(loadStaticRoutes).toHaveBeenCalledTimes(1);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(log).not.toHaveBeenCalled();
  });

  it("does nothing without a table, without GO_API_URL, or for the app's own Markdown fetch", () => {
    routeRequest(request("/cu", { "x-elc-internal-md": "1" }));
    vi.stubEnv("GO_API_URL", "");
    routeRequest(request("/cu"));
    expect(startRoutingClient).not.toHaveBeenCalled();
    vi.stubEnv("GO_API_URL", "http://api:8090");
    startRoutingClient.mockReturnValue({ table: () => null, stop() {} });
    routeRequest(request("/cu"));
    expect(log).not.toHaveBeenCalled();
  });

  it("leaves /agent-md alone", () => {
    expect(routeRequest(request("/agent-md/gone", { host: "dienmayelc.com.vn" }))).toBeNull();
  });

  it("never throws", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    startRoutingClient.mockImplementation(() => {
      throw new Error("boom");
    });
    expect(routeRequest(request("/cu"))).toBeNull();
    expect(error).toHaveBeenCalled();
  });
});

describe("routeRequest, comparison marker", () => {
  it("logs the elc_cmp marker of a request", () => {
    routeRequest(request("/mat?elc_cmp=0a1b2c3d-17"));
    routeRequest(request("/x.php?elc_cmp=0a1b2c3d-18"));
    routeRequest(request("/cu?gclid=1&elc_cmp=0a1b2c3d-19"));
    expect(lines().map((line: { mark?: string }) => line.mark)).toEqual(["0a1b2c3d-17", "0a1b2c3d-18", "0a1b2c3d-19"]);
  });

  it("ignores a marker that is not 8 hex digits, a dash and a number", () => {
    for (const bad of ["", "x", "0A1B2C3D-1", "0a1b2c3d-", "0a1b2c3d-12345678", "0a1b2c3d-1%0A", "0a1b2c3d-1-2"]) {
      routeRequest(request(`/mat?elc_cmp=${bad}`));
    }
    expect(lines().every((line: { mark?: string }) => !("mark" in line))).toBe(true);
    expect(lines()).toHaveLength(7);
  });

  it("logs exactly the old JSON when there is no marker", () => {
    routeRequest(request("/mat"));
    expect(Object.keys(lines()[0])).toEqual(["time", "path", "decision", "rule", "version", "instance", "dryRun"]);
  });

  it("never throws because of a marker", () => {
    expect(routeRequest(request("/mat?elc_cmp=%E0%A4%A&elc_cmp=0a1b2c3d-1"))).toBeNull();
    expect(lines()).toHaveLength(1);
  });
});

describe("routeRequest, ROUTING=off", () => {
  it("does nothing at all", () => {
    vi.stubEnv("ROUTING", "off");
    for (const url of ["/cu", "/mat", "/agent-md/gone"]) expect(routeRequest(request(url)), url).toBeNull();
    expect(startRoutingClient).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });
});

describe("routeRequest, ROUTING=enforce", () => {
  beforeEach(() => vi.stubEnv("ROUTING", "enforce"));

  it("answers 308 with a short cache", () => {
    const response = routeRequest(request("/cu?gclid=1"))!;
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe("http://localhost/moi?gclid=1");
    expect(response.headers.get("cache-control")).toBe("public, max-age=300");
    expect(lines()[0]).toMatchObject({ decision: 308, rule: "redirect", dryRun: false });
  });

  it("answers 410 in HTML or Markdown, never cached", async () => {
    const html = routeRequest(request("/mat"))!;
    expect([html.status, html.headers.get("cache-control"), html.headers.get("vary")]).toEqual([410, "no-store", "Accept"]);
    expect(html.headers.get("content-type")).toContain("text/html");
    const markdown = routeRequest(request("/mat.md"))!;
    expect([markdown.status, markdown.headers.get("cache-control"), markdown.headers.get("vary")]).toEqual([410, "no-store", "Accept"]);
    expect(markdown.headers.get("content-type")).toContain("text/markdown");
    expect(await markdown.text()).toContain("# 410 Gone");
  });

  it("answers a probe with a short 404", () => {
    const response = routeRequest(request("/x.php"))!;
    expect([response.status, response.headers.get("cache-control")]).toEqual([404, "no-store"]);
  });

  it("hides /agent-md from outside, but not from the app's own rewrite", () => {
    for (const host of ["dienmayelc.com.vn", "127.0.0.1.evil.vn"]) {
      expect(routeRequest(request("/agent-md/gone", { host }))?.status, host).toBe(404);
    }
    for (const host of ["localhost:3000", "127.0.0.1:3000", "[::1]:3000"]) {
      expect(routeRequest(request("/agent-md/gone", { host })), host).toBeNull();
    }
  });
});

const note = (url: string, headers: Record<string, string> = {}) => routeWithNote(request(url, headers)).note;

describe("x-elc-route, ROUTING=enforce", () => {
  beforeEach(() => vi.stubEnv("ROUTING", "enforce"));

  it("tells the decision, the rule and the table on every answer of the router", async () => {
    const header = (response: Response | null) => response?.headers.get("x-elc-route");
    expect(header(routeRequest(request("/cu")))).toBe("308;redirect;v=v1");
    expect(header(routeRequest(request("/mat")))).toBe("410;gone;v=v1");
    expect(header(routeRequest(request("/mat.md")))).toBe("410;gone;v=v1");
    expect(header(routeRequest(request("/mat", { accept: "text/markdown" })))).toBe("410;gone;v=v1");
    expect(header(routeRequest(request("/x.php")))).toBe("404;probe;v=v1");
  });

  it("names the hidden /agent-md without a table version", () => {
    const response = routeRequest(request("/agent-md/gone", { host: "dienmayelc.com.vn" }))!;
    expect([response.status, response.headers.get("x-elc-route")]).toEqual([404, "404;hidden;v=-"]);
  });

  it("never carries the query, the path or anything of the visitor", () => {
    for (const url of ["/cu?gclid=1&email=a@b.vn", "/x.php?token=abc", "/mat?q=%E0%A4%A"]) {
      expect(routeRequest(request(url))!.headers.get("x-elc-route"), url).toMatch(/^\d{3};[a-z-]+;v=v1$/);
    }
  });

  it("keeps the value short, one line of ASCII, whatever the version holds", () => {
    const long = parseTable(
      JSON.stringify({ version: "0123456789abcdefghij", redirects: [{ from: "/cu", to: "/moi" }], live: ["/moi"], gone: [] }),
    ) as { table: RoutingTable };
    startRoutingClient.mockReturnValue({ table: () => long.table, stop() {} });
    expect(routeRequest(request("/cu"))!.headers.get("x-elc-route")).toBe("308;redirect;v=0123456789ab");
    const odd = parseTable(
      JSON.stringify({ version: "a\r\nb é;c", redirects: [{ from: "/cu", to: "/moi" }], live: ["/moi"], gone: [] }),
    ) as { table: RoutingTable };
    startRoutingClient.mockReturnValue({ table: () => odd.table, stop() {} });
    delete (globalThis as { __elcRouting?: unknown }).__elcRouting;
    expect(routeRequest(request("/cu"))!.headers.get("x-elc-route")).toBe("308;redirect;v=abc");
  });

  it("gives a note for a request it lets through, so the page can say why", () => {
    expect(note("/moi")).toBe("pass;live;v=v1");
    expect(note("/co-san")).toBe("pass;static;v=v1");
    expect(note("/la")).toBe("pass;unknown;v=v1");
    expect(note("/hong")).toBe("pass;target-not-found;v=v1");
  });

  it("rewords a note for a path that cannot be decoded, keeping the table version", () => {
    expect(badEncoding("pass;unknown;v=abc123")).toBe("400;bad-encoding;v=abc123");
    expect(badEncoding("pass;live;v=-")).toBe("400;bad-encoding;v=-");
  });

  it("gives no separate note for an answer of its own: the header is already on it", () => {
    const { response, note } = routeWithNote(request("/cu"));
    expect([response?.status, note]).toEqual([308, null]);
  });

  it("gives no note when it decides nothing", () => {
    expect(note("/moi", { "x-elc-internal-md": "1" })).toBeNull();
    expect(note("/agent-md/gone", { host: "localhost:3000" })).toBeNull();
    startRoutingClient.mockReturnValue({ table: () => null, stop() {} });
    expect(note("/moi")).toBeNull();
  });
});

describe("x-elc-route, log only", () => {
  it("adds no header and no note, so a visitor sees nothing new", () => {
    for (const mode of ["", "on"]) {
      vi.stubEnv("ROUTING", mode);
      for (const url of ["/cu", "/mat", "/x.php", "/moi", "/la", "/hong"]) {
        const { response, note } = routeWithNote(request(url));
        expect([response, note], `${mode} ${url}`).toEqual([null, null]);
      }
    }
  });

  it("gives no note with ROUTING=off", () => {
    vi.stubEnv("ROUTING", "off");
    expect(note("/moi")).toBeNull();
  });
});

describe("routing stats from requests", () => {
  for (const mode of ["", "enforce"]) {
    it(`counts what the router decides, ROUTING=${mode || "on"}`, () => {
      vi.stubEnv("ROUTING", mode);
      loadStaticRoutes.mockReturnValue(buildStaticRoutes(["/co-san", "/trang"], []));
      for (const url of ["/cu", "/mat", "/mat", "/x.php", "/co-san", "/trang", "/moi", "/la"]) routeRequest(request(url));
      expect(routingStats().read()).toMatchObject({ redirects: 1, gone: 2, probes: 1, staticWins: 1 });
      expect(routingStats().read().topGone).toEqual([{ path: "/mat", count: 2 }]);
    });
  }

  it("counts nothing with ROUTING=off", () => {
    vi.stubEnv("ROUTING", "off");
    routeRequest(request("/mat"));
    expect(routingStats().read().gone).toBe(0);
  });
});

describe("routing stats never get in the way", () => {
  it("lets the request through unchanged when counting throws", () => {
    vi.stubEnv("ROUTING", "enforce");
    const stats = routingStats();
    vi.spyOn(stats, "record").mockImplementation(() => {
      throw new Error("boom");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(routeRequest(request("/cu"))?.status).toBe(308);
    expect(routeWithNote(request("/moi")).note).toBe("pass;live;v=v1");
  });
});
