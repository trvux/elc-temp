// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startRoutingClient, type RoutingClient } from "../client";

const frame = (version: string, from = "/a", to = "/b") =>
  `event: table\ndata: ${JSON.stringify({ version, redirects: [{ from, to }], live: [], gone: [] })}\n\n`;

type Api = {
  url: string;
  requests: () => number;
  urls: () => string[];
  send: (chunk: string | Buffer) => void;
  down: () => Promise<void>;
  up: () => Promise<void>;
};

const cleanups: (() => unknown)[] = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

// A real server: `onRequest` decides what one connection gets.
async function startApi(onRequest: (res: ServerResponse) => void): Promise<Api> {
  let server: Server;
  let port = 0;
  let requests = 0;
  const urls: string[] = [];
  const open = new Set<ServerResponse>();
  const up = () =>
    new Promise<void>((resolve) => {
      server = createServer((req, res) => {
        requests++;
        urls.push(req.url ?? "");
        open.add(res);
        res.on("close", () => open.delete(res));
        onRequest(res);
      }).listen(port, "127.0.0.1", () => {
        port = (server.address() as AddressInfo).port;
        resolve();
      });
    });
  const down = () =>
    new Promise<void>((resolve) => {
      server.closeAllConnections();
      server.close(() => resolve());
    });
  await up();
  cleanups.push(down);
  return {
    url: `http://127.0.0.1:${port}/routing-stream`,
    requests: () => requests,
    urls: () => urls,
    send: (chunk) => open.forEach((res) => res.write(chunk)),
    down,
    up,
  };
}

const stream = (first?: string) => (res: ServerResponse) => {
  res.writeHead(200, { "content-type": "text/event-stream" });
  res.flushHeaders();
  if (first) res.write(first);
};

function client(url: string, extra: Partial<Parameters<typeof startRoutingClient>[0]> = {}): RoutingClient {
  const c = startRoutingClient({ url, retryMs: 20, warn: () => {}, ...extra });
  cleanups.push(() => c.stop());
  return c;
}

const version = (c: RoutingClient, expected: string) =>
  vi.waitFor(() => expect(c.table()?.version).toBe(expected), { timeout: 2000, interval: 5 });
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("routing client", () => {
  it("has no table before the first event", async () => {
    const api = await startApi(stream());
    expect(client(api.url).table()).toBeNull();
  });

  it("receives the table and replaces it on a new event", async () => {
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url);
    await version(c, "v1");
    expect(c.table()?.redirects.get("/a")).toBe("/b");
    api.send(frame("v2", "/a", "/c"));
    await version(c, "v2");
    expect(c.table()?.redirects.get("/a")).toBe("/c");
    expect(api.requests()).toBe(1);
  });

  it("survives an event split across chunks, inside a multibyte character", async () => {
    const api = await startApi(stream());
    const c = client(api.url);
    await vi.waitFor(() => expect(api.requests()).toBe(1));
    const bytes = Buffer.from(frame("v1", "/a", "/má"));
    const cut = bytes.indexOf(Buffer.from("á")) + 1;
    api.send(bytes.subarray(0, cut));
    await pause(30);
    expect(c.table()).toBeNull();
    api.send(bytes.subarray(cut));
    await version(c, "v1");
    expect(c.table()?.redirects.get("/a")).toBe("/má");
  });

  it("keeps the last table while the server is down, then reconnects", async () => {
    let current = frame("v1");
    const api = await startApi((res) => stream(current)(res));
    const c = client(api.url);
    await version(c, "v1");
    await api.down();
    await pause(80);
    expect(c.table()?.version).toBe("v1");
    current = frame("v2");
    await api.up();
    await version(c, "v2");
  });

  it("connects without have when it holds nothing", async () => {
    const api = await startApi(stream());
    client(api.url);
    await vi.waitFor(() => expect(api.urls()).toEqual(["/routing-stream"]), { timeout: 2000, interval: 5 });
  });

  it("connects with have set to the version it holds", async () => {
    let current = frame("v1");
    const api = await startApi((res) => stream(current)(res));
    const c = client(api.url);
    await version(c, "v1");
    await api.down();
    current = frame("v2");
    await api.up();
    await version(c, "v2");
    expect(api.urls()).toEqual(["/routing-stream", "/routing-stream?have=v1"]);
  });

  it("keeps sending the old version after a rejected table", async () => {
    let current = frame("v1");
    const api = await startApi((res) => stream(current)(res));
    const c = client(api.url);
    await version(c, "v1");
    current = "event: table\ndata: {oops\n\n";
    api.send(current);
    await vi.waitFor(() => expect(api.urls().length).toBeGreaterThanOrEqual(2), { timeout: 2000, interval: 5 });
    expect(api.urls()[1]).toBe("/routing-stream?have=v1");
    expect(c.table()?.version).toBe("v1");
  });

  it("sends have from the saved table, before the server has said anything", async () => {
    const dir = mkdtempSync(path.join(tmpdir(), "routing-have-"));
    cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
    const file = path.join(dir, "table.json");
    const saved = client((await startApi(stream(frame("v7")))).url, { snapshot: file });
    await version(saved, "v7");
    await vi.waitFor(() => expect(readFileSync(file, "utf8")).toContain("v7"), { timeout: 2000, interval: 5 });
    const silent = await startApi(stream());
    client(silent.url, { snapshot: file });
    await vi.waitFor(() => expect(silent.urls()).toEqual(["/routing-stream?have=v7"]), { timeout: 2000, interval: 5 });
  });

  it("keeps the last table on a malformed event, and reconnects", async () => {
    const warn = vi.fn();
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url, { warn });
    await version(c, "v1");
    api.send("event: table\ndata: {broken\n\n");
    await vi.waitFor(() => expect(api.requests()).toBeGreaterThan(1));
    expect(c.table()?.version).toBe("v1");
    expect(warn).toHaveBeenCalled();
  });

  it("retries on a non-200 status and warns once", async () => {
    const warn = vi.fn();
    const api = await startApi((res) => res.writeHead(404).end());
    const c = client(api.url, { warn });
    await vi.waitFor(() => expect(api.requests()).toBeGreaterThan(3));
    expect(c.table()).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("warns again when the table comes back", async () => {
    const warn = vi.fn();
    let healthy = false;
    const api = await startApi((res) => (healthy ? stream(frame("v1"))(res) : res.writeHead(500).end()));
    const c = client(api.url, { warn });
    await vi.waitFor(() => expect(warn).toHaveBeenCalledTimes(1));
    healthy = true;
    await version(c, "v1");
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("gives up on a server that never answers, and retries", async () => {
    const api = await startApi(() => {});
    client(api.url, { firstTableTimeoutMs: 40 });
    await vi.waitFor(() => expect(api.requests()).toBeGreaterThan(2));
  });

  it("does not cut a quiet stream once it has a table", async () => {
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url, { firstTableTimeoutMs: 40 });
    await version(c, "v1");
    await pause(150);
    expect(api.requests()).toBe(1);
  });

  it("stops reconnecting after stop()", async () => {
    const api = await startApi((res) => res.writeHead(500).end());
    const c = client(api.url);
    await vi.waitFor(() => expect(api.requests()).toBeGreaterThan(0));
    c.stop();
    await pause(40);
    const seen = api.requests();
    await pause(100);
    expect(api.requests()).toBe(seen);
  });
});

const saved = (version: string) => JSON.stringify({ version, redirects: [], live: [], gone: [] });

function folder() {
  const dir = mkdtempSync(path.join(tmpdir(), "elc-client-"));
  cleanups.push(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

describe("routing client: watchdog and limits", () => {
  it("reconnects after three silent beats", async () => {
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url, { idleMs: 80 });
    await version(c, "v1");
    await vi.waitFor(() => expect(api.requests()).toBeGreaterThan(1), { timeout: 1000 });
    expect(c.table()?.version).toBe("v1");
  });

  it("keeps the connection while heartbeat comments arrive", async () => {
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url, { idleMs: 120 });
    await version(c, "v1");
    for (let i = 0; i < 10; i++) {
      api.send(": ping\n\n");
      await pause(30);
    }
    expect(api.requests()).toBe(1);
  });

  it("keeps the old table when the new one is rejected, and says why", async () => {
    const warn = vi.fn();
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url, { warn });
    await version(c, "v1");
    api.send(
      `event: table\ndata: ${JSON.stringify({ version: "v2", redirects: [{ from: "/a", to: "/b" }, { from: "/a/", to: "/c" }], live: [], gone: [] })}\n\n`,
    );
    await vi.waitFor(() => expect(warn).toHaveBeenCalled());
    expect(c.table()?.version).toBe("v1");
    expect(warn.mock.calls[0][0]).toContain("two redirect targets for /a");
  });

  it("drops a connection whose event outgrows the limit", async () => {
    const warn = vi.fn();
    const api = await startApi(stream());
    client(api.url, { maxBytes: 1000, warn });
    await vi.waitFor(() => expect(api.requests()).toBe(1));
    api.send(`event: table\ndata: ${"x".repeat(2000)}`);
    await vi.waitFor(() => expect(api.requests()).toBeGreaterThan(1));
    expect(warn.mock.calls[0][0]).toContain("too large");
  });

  it("does not throw for an unusable url, and keeps trying", async () => {
    for (const url of ["not a url", "https://127.0.0.1:1/routing-stream"]) {
      const warn = vi.fn();
      expect(() => client(url, { warn }), url).not.toThrow();
      await vi.waitFor(() => expect(warn).toHaveBeenCalledTimes(1));
    }
  });

  it("tells about each new version once", async () => {
    const onTable = vi.fn();
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url, { onTable });
    await version(c, "v1");
    api.send(frame("v1"));
    api.send(frame("v2"));
    await version(c, "v2");
    expect(onTable.mock.calls.map(([table]) => table.version)).toEqual(["v1", "v2"]);
  });
});

describe("routing client: snapshot", () => {
  it("serves the saved table before the API answers, even when it hangs", async () => {
    const file = path.join(folder(), "table.json");
    writeFileSync(file, saved("disk"));
    const onTable = vi.fn();
    const api = await startApi(() => {});
    const c = client(api.url, { snapshot: file, onTable, firstTableTimeoutMs: 40 });
    expect(c.table()?.version).toBe("disk");
    expect(onTable).toHaveBeenCalledTimes(1);
    await vi.waitFor(() => expect(api.requests()).toBeGreaterThan(1));
    expect(c.table()?.version).toBe("disk");
  });

  it("ignores a corrupt saved file", async () => {
    const file = path.join(folder(), "table.json");
    writeFileSync(file, '{"version":"half');
    const api = await startApi(stream());
    expect(client(api.url, { snapshot: file }).table()).toBeNull();
  });

  it("saves only accepted tables", async () => {
    const file = path.join(folder(), "table.json");
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url, { snapshot: file });
    await version(c, "v1");
    await vi.waitFor(() => expect(JSON.parse(readFileSync(file, "utf8")).version).toBe("v1"));
    api.send('event: table\ndata: {"version":"bad"}\n\n');
    await vi.waitFor(() => expect(api.requests()).toBeGreaterThan(1));
    expect(JSON.parse(readFileSync(file, "utf8")).version).toBe("v1");
  });

  it("keeps working when the file cannot be written, and warns once", async () => {
    const dir = folder();
    writeFileSync(path.join(dir, "blocked"), "");
    const warn = vi.fn();
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url, { snapshot: path.join(dir, "blocked/table.json"), warn });
    await version(c, "v1");
    api.send(frame("v2"));
    await version(c, "v2");
    await pause(50);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("routing client: a rejected table while already failing", () => {
  it("still says why, once for the same reason", async () => {
    const warn = vi.fn();
    const bad = 'event: table\ndata: {"version":"bad"}\n\n';
    let healthy = true;
    const api = await startApi((res) => stream(healthy ? frame("v1") : bad)(res));
    const c = client(api.url, { warn });
    await version(c, "v1");
    healthy = false;
    await api.down();
    await vi.waitFor(() => expect(warn).toHaveBeenCalledTimes(1));
    await api.up();
    await vi.waitFor(() => expect(api.requests()).toBeGreaterThan(5));
    const reasons = warn.mock.calls.map(([message]) => message).filter((m) => m.includes("rejected"));
    expect(reasons).toHaveLength(1);
    expect(reasons[0]).toContain("missing or wrong");
    expect(c.table()?.version).toBe("v1");
  });
});

describe("routing client: status for /admin/routing", () => {
  it("knows nothing before a table", async () => {
    const api = await startApi(stream());
    expect(client(api.url).status()).toEqual({ loadedAt: null, from: null, rejection: null });
  });

  it("tells when the running version was loaded and from where", async () => {
    const api = await startApi(stream(frame("v1")));
    const before = Date.now();
    const c = client(api.url);
    await version(c, "v1");
    const { loadedAt, from } = c.status();
    expect(from).toBe("stream");
    expect(Date.parse(loadedAt ?? "")).toBeGreaterThanOrEqual(before);
  });

  it("keeps the load time when the same version arrives again", async () => {
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url);
    await version(c, "v1");
    const first = c.status().loadedAt;
    await pause(5);
    api.send(frame("v1"));
    await pause(20);
    expect(c.status().loadedAt).toBe(first);
  });

  it("says the table came from disk", async () => {
    const file = path.join(folder(), "table.json");
    writeFileSync(file, saved("disk"));
    const api = await startApi(() => {});
    expect(client(api.url, { snapshot: file }).status().from).toBe("disk");
  });

  it("remembers the last rejection, even after a good table", async () => {
    const api = await startApi(stream(frame("v1")));
    const c = client(api.url);
    await version(c, "v1");
    api.send(`event: table\ndata: {"version":"v2"}\n\n`);
    await vi.waitFor(() => expect(c.status().rejection).not.toBeNull());
    const { rejection } = c.status();
    expect(rejection?.error).toContain("missing or wrong");
    expect(Number.isNaN(Date.parse(rejection?.at ?? ""))).toBe(false);
    api.send(frame("v3"));
    await version(c, "v3");
    expect(c.status().rejection?.error).toContain("missing or wrong");
  });

  it("counts a corrupt saved file as a rejection", async () => {
    const file = path.join(folder(), "table.json");
    writeFileSync(file, '{"version":"half');
    const api = await startApi(stream());
    expect(client(api.url, { snapshot: file }).status().rejection).not.toBeNull();
  });
});

describe("routing client: status after a restart", () => {
  it("says stream once Go sends the version already loaded from disk", async () => {
    const file = path.join(folder(), "table.json");
    writeFileSync(file, saved("v1"));
    const api = await startApi(stream(`event: table\ndata: ${saved("v1")}\n\n`));
    const c = client(api.url, { snapshot: file });
    expect(c.status().from).toBe("disk");
    const fromDisk = c.status().loadedAt;
    await vi.waitFor(() => expect(c.status().from).toBe("stream"), { timeout: 2000, interval: 5 });
    expect(Date.parse(c.status().loadedAt ?? "")).toBeGreaterThanOrEqual(Date.parse(fromDisk ?? ""));
  });
});
