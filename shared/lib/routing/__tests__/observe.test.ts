// @vitest-environment node
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseTable } from "../table";

const startRoutingClient = vi.fn();
vi.mock("../client", () => ({ startRoutingClient: (o: unknown) => startRoutingClient(o) }));

import { observeRoute } from "../observe";

const parsed = parseTable('{"version":"v1","redirects":[{"from":"/cu","to":"/moi"}],"live":[],"gone":[]}');
const table = "table" in parsed ? parsed.table : null;
const request = (path: string) => new NextRequest(`http://localhost${path}`);
let log: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  vi.stubEnv("GO_API_URL", "http://api:8090/");
  vi.stubEnv("NODE_APP_INSTANCE", "1");
  delete (globalThis as { __elcRouting?: unknown }).__elcRouting;
  startRoutingClient.mockReset().mockReturnValue({ table: () => table, stop() {} });
  log = vi.spyOn(console, "log").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  log.mockRestore();
});

describe("observeRoute", () => {
  it("logs one JSON line with exactly those fields", () => {
    observeRoute(request("/cu?gclid=1"));
    expect(log).toHaveBeenCalledTimes(1);
    const line = String(log.mock.calls[0][0]);
    expect(line).not.toContain("\n");
    const { time, ...rest } = JSON.parse(line);
    expect(new Date(time).toISOString()).toBe(time);
    expect(rest).toEqual({
      path: "/cu",
      decision: 308,
      target: "/moi?gclid=1",
      version: "v1",
      instance: `1:${process.pid}`,
      dryRun: true,
    });
  });

  it("opens one client for the whole process", () => {
    observeRoute(request("/cu"));
    observeRoute(request("/cu"));
    expect(startRoutingClient).toHaveBeenCalledTimes(1);
    expect(startRoutingClient).toHaveBeenCalledWith({ url: "http://api:8090/routing-stream" });
  });

  it("logs nothing without a match or without a table", () => {
    observeRoute(request("/khac"));
    delete (globalThis as { __elcRouting?: unknown }).__elcRouting;
    startRoutingClient.mockReturnValue({ table: () => null, stop() {} });
    observeRoute(request("/cu"));
    expect(log).not.toHaveBeenCalled();
  });

  it("ignores the app's own fetch of a page it is turning into Markdown", () => {
    observeRoute(new NextRequest("http://localhost/cu", { headers: { "x-elc-internal-md": "1" } }));
    expect(log).not.toHaveBeenCalled();
  });

  it("does nothing when ROUTING=off", () => {
    vi.stubEnv("ROUTING", "off");
    observeRoute(request("/cu"));
    expect(startRoutingClient).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });

  it("does nothing without GO_API_URL", () => {
    vi.stubEnv("GO_API_URL", "");
    observeRoute(request("/cu"));
    expect(startRoutingClient).not.toHaveBeenCalled();
  });

  it("never throws", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    startRoutingClient.mockImplementation(() => {
      throw new Error("bad url");
    });
    expect(() => observeRoute(request("/cu"))).not.toThrow();
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });
});
