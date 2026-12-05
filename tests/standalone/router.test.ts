import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startApp, startFakeGo } from "./harness";

type App = Awaited<ReturnType<typeof startApp>>;
type Go = Awaited<ReturnType<typeof startFakeGo>>;

const ROWS: [string, string][] = [
  ["/cu", "/moi"],
  ["/máy-cu", "/may-moi"],
];

// Everything a visitor sees, without what differs between any two requests.
async function snapshot(app: App, url: string, headers?: Record<string, string>) {
  const response = await app.get(url, headers);
  const seen = [...response.headers]
    .filter(([name]) => name !== "date")
    // The two apps listen on different ports.
    .map(([name, value]) => [name, value.replace(/localhost:\d+/g, "localhost:<port>")])
    .map(([name, value]) =>
      name === "set-cookie"
        ? [name, value.replace(/=[^;,]*/, "=<value>").replace(/Expires=[^;]+/gi, "Expires=<date>")]
        : [name, value],
    );
  // A streamed page orders its inline data chunks differently from one request to the next.
  const body = (await response.text()).replace(/<script>self\.__next_f\.push\([\s\S]*?<\/script>/g, "");
  return { status: response.status, headers: seen, body };
}

describe("routing step 0.2 on the standalone build", () => {
  let go: Go;
  let app: App;
  let off: App;

  beforeAll(async () => {
    go = await startFakeGo();
    go.push("v1", ROWS);
    app = await startApp({ GO_API_URL: go.url });
    off = await startApp({ GO_API_URL: go.url, ROUTING: "off" });
    await app.waitForVersion("v1", "/cu");
  });
  afterAll(async () => {
    await app?.stop();
    await off?.stop();
    await go?.down();
  });

  it("logs the target and keeps the query", async () => {
    const [decision] = await app.logged("/cu?gclid=1");
    expect(decision).toMatchObject({ path: "/cu", decision: 308, target: "/moi?gclid=1", dryRun: true });
  });

  it("sees a trailing slash after Next has removed it", async () => {
    const before = app.decisions().length;
    const first = await app.get("/cu/?a=1");
    expect(first.status).toBe(308);
    expect(first.headers.get("location")).toBe("/cu?a=1");
    const added = [...(await app.logged("/cu?a=1"))];
    expect(app.decisions().length - before).toBe(1);
    expect(added[0].target).toBe("/moi?a=1");
  });

  it("finds one row under every encoding, and survives a broken one", async () => {
    for (const url of ["/m%C3%A1y-cu", "/m%c3%a1y-cu", "/ma%CC%81y-cu"]) {
      expect((await app.logged(url))[0]?.target, url).toBe("/may-moi");
    }
    await app.logged("/%zz");
    await app.logged("/%E0%A4%A");
    expect(app.running()).toBe(true);
  });

  it("writes one line for a Markdown request, although Proxy runs again after the rewrite", async () => {
    const lines = await app.logged("/cu.md");
    expect(lines.map((line) => line.target)).toEqual(["/moi.md"]);
  });

  it("answers exactly as it does with the router off", async () => {
    const requests: [string, Record<string, string>?][] = [
      ["/cu?gclid=1"],
      ["/cu/"],
      ["/cu.md"],
      ["/cu", { accept: "text/markdown" }],
      ["/khong-co-trang-nay"],
      ["/robots.txt"],
      ["/admin"],
    ];
    for (const [url, headers] of requests) {
      await snapshot(app, url, headers);
      await snapshot(off, url, headers);
      expect(await snapshot(app, url, headers), url).toEqual(await snapshot(off, url, headers));
    }
    expect(off.decisions()).toEqual([]);
  });

  it("uses a new table without a restart", async () => {
    go.push("v2", [["/cu", "/moi-hon"]]);
    expect((await app.waitForVersion("v2", "/cu")).target).toBe("/moi-hon");
  });

  it("keeps serving and keeps the last table while the API is away, then reconnects", async () => {
    await go.down();
    expect((await app.get("/robots.txt")).status).toBe(200);
    expect((await app.logged("/cu"))[0]).toMatchObject({ version: "v2", target: "/moi-hon" });
    go.push("v3", [["/cu", "/moi-nhat"]]);
    await go.up();
    expect((await app.waitForVersion("v3", "/cu")).target).toBe("/moi-nhat");
  });
});

describe("routing step 0.2 without a table", () => {
  it("does not make a request wait for an API that never answers", async () => {
    const go = await startFakeGo({ hang: true });
    const app = await startApp({ GO_API_URL: go.url });
    try {
      for (let i = 0; i < 2; i++) {
        const started = Date.now();
        expect((await app.get("/robots.txt")).status).toBe(200);
        expect(Date.now() - started).toBeLessThan(2000);
      }
      expect(app.decisions()).toEqual([]);
    } finally {
      await app.stop();
      await go.down();
    }
  });

  it("serves and decides nothing when the API is down from the start, then picks it up", async () => {
    const go = await startFakeGo();
    await go.down();
    const app = await startApp({ GO_API_URL: go.url });
    try {
      expect((await app.get("/robots.txt")).status).toBe(200);
      expect(await app.logged("/cu")).toEqual([]);
      go.push("v1", ROWS);
      await go.up();
      await app.waitForVersion("v1", "/cu");
    } finally {
      await app.stop();
      await go.down();
    }
  });
});
