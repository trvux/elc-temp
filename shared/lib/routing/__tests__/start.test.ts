// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const startRoutingClient = vi.fn();
vi.mock("../client", () => ({ startRoutingClient: (...args: unknown[]) => startRoutingClient(...args) }));
vi.mock("../static-routes", () => ({ loadStaticRoutes: () => ({ has: () => false, list: [] }) }));

import { ensureRoutingClient } from "../start";
import { register } from "../../../../instrumentation";

const holder = globalThis as { __elcRouting?: unknown; __elcStatics?: unknown };
const env = { ...process.env };

beforeEach(() => {
  delete holder.__elcRouting;
  delete holder.__elcStatics;
  startRoutingClient.mockReset().mockReturnValue({ table: () => null, stop() {} });
  process.env.GO_API_URL = "http://api.test/";
  delete process.env.ROUTING;
});
afterEach(() => {
  process.env = { ...env };
  vi.restoreAllMocks();
});

describe("ensureRoutingClient", () => {
  it("starts one client however many times it is asked", () => {
    const first = ensureRoutingClient();
    expect(first).not.toBeNull();
    expect(ensureRoutingClient()).toBe(first);
    expect(startRoutingClient).toHaveBeenCalledTimes(1);
    expect(startRoutingClient.mock.calls[0][0].url).toBe("http://api.test/routing-stream");
  });

  it("starts nothing with ROUTING=off or without GO_API_URL", () => {
    process.env.ROUTING = "off";
    expect(ensureRoutingClient()).toBeNull();
    process.env.ROUTING = "on";
    delete process.env.GO_API_URL;
    expect(ensureRoutingClient()).toBeNull();
    expect(startRoutingClient).not.toHaveBeenCalled();
  });

  it("lets the error out when starting throws, and tries again next time", () => {
    startRoutingClient.mockImplementationOnce(() => {
      throw new Error("boom");
    });
    expect(() => ensureRoutingClient()).toThrow("boom");
    expect(ensureRoutingClient()).not.toBeNull();
  });
});

describe("register", () => {
  it("starts the client in the nodejs runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    await register();
    expect(startRoutingClient).toHaveBeenCalledTimes(1);
  });

  it("does nothing in the edge runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    await register();
    expect(startRoutingClient).not.toHaveBeenCalled();
  });

  it("catches the error and does not stop the server", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    startRoutingClient.mockImplementation(() => {
      throw new Error("boom");
    });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(register()).resolves.toBeUndefined();
    expect(error).toHaveBeenCalled();
  });
});
