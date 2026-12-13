import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { isProbe } from "../../shared/lib/routing/decide";
import { loadStaticRoutes } from "../../shared/lib/routing/static-routes";
import { parseTable, routeKey } from "../../shared/lib/routing/table";
import { pause, startApp, startFakeGo, type Rows } from "./harness";

type App = Awaited<ReturnType<typeof startApp>>;
type Go = Awaited<ReturnType<typeof startFakeGo>>;

const ROWS: Rows = {
  redirects: [
    ["/cu", "/moi"],
    ["/máy-cu", "/may-moi"],
  ],
  live: ["/moi", "/may-moi", "/moi-hon", "/moi-nhat"],
  gone: ["/mat"],
};
const moved = (target: string): Rows => ({ ...ROWS, redirects: [["/cu", target]] });

// Everything a visitor sees, without what differs between any two requests.
async function snapshot(app: App, url: string, headers?: Record<string, string>, ignore: string[] = []) {
  const response = await app.get(url, headers);
  const seen = [...response.headers]
    .filter(([name]) => name !== "date" && !ignore.includes(name))
    // The two apps listen on different ports.
    .map(([name, value]) => [name, value.replace(/localhost:\d+/g, "localhost:<port>")])
    .map(([name, value]) =>
      name === "set-cookie"
        ? [name, value.replace(/=[^;,]*/, "=<value>").replace(/Expires=[^;]+/gi, "Expires=<date>")]
        : [name, value],
    );
  // A streamed page orders its inline data chunks differently from one request to the next.
  // A streamed page orders its inline data from one request to the next: compare it line by line, sorted.
  const text = await response.text();
  const chunk = /<script>self\.__next_f\.push\(([\s\S]*?)\)<\/script>/g;
  const data = [...text.matchAll(chunk)].map((match) => String(JSON.parse(match[1])[1] ?? "")).join("");
  const body = text.replace(chunk, "") + data.split("\n").sort().join("\n");
  return { status: response.status, headers: seen, body };
}

describe("routing, log only, on the standalone build", () => {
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

  it("answers a path it cannot decode with a 400, router or not (elc-temp#80)", async () => {
    for (const url of ["/%E0%A4%A", "/%zz", "/%E0%A4%A/x", "/san-pham/%E0%A4%A"]) {
      expect((await app.get(url)).status, url).toBe(400);
      expect((await off.get(url)).status, url).toBe(400);
    }
    // The 400 says what is wrong and is never cached.
    const bad = await app.get("/%E0%A4%A");
    expect(bad.headers.get("cache-control")).toBe("no-store");
    expect(bad.headers.get("content-type")).toContain("text/plain");
    expect(await bad.text()).toContain("not valid percent-encoded");
    // Valid encodings still reach the router and the pages.
    const valid = await app.logged("/m%C3%A1y-cu");
    expect(valid[0]?.target).toBe("/may-moi");
    expect((await app.get("/m%C3%A1y-cu")).status).toBe(404);
    // An encoded slash or percent sign decodes fine, so no route matches it: a plain 404.
    for (const url of ["/khong-co%2Fnay/x", "/khong-co%252Fnay/x", "/khong%2Dco/x"]) {
      expect((await app.get(url)).status, url).toBe(404);
    }
    // A NUL byte decodes fine but Go refuses it (the [slug] page then gave a 500): answer 400 here, as nginx does.
    for (const url of ["/%00", "/a%00b", "/x/%00", "/%00.env.live", "/san-pham/%00x"]) {
      expect((await app.get(url)).status, url).toBe(400);
      expect((await off.get(url)).status, url).toBe(400);
    }
    // No page answers here without the real API, so only "not a 400" can be said.
    expect((await app.get("/san-pham/m%C3%A1y")).status).not.toBe(400);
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
      ["/mat"],
      ["/mat.md"],
      ["/x.php"],
      ["/agent-md/gone", { accept: "text/markdown" }],
      ["/file.svg?gclid=1"],
    ];
    for (const [url, headers] of requests) {
      await snapshot(app, url, headers);
      await snapshot(off, url, headers);
      expect(await snapshot(app, url, headers), url).toEqual(await snapshot(off, url, headers));
    }
    expect(off.decisions()).toEqual([]);
  });

  it("logs a gone row and still answers as before", async () => {
    expect((await app.logged("/mat"))[0]).toMatchObject({ path: "/mat", decision: 410, dryRun: true });
    expect((await app.get("/mat")).status).not.toBe(410);
    expect((await app.get("/agent-md/gone")).status).toBe(410);
  });

  it("adds no x-elc-route header while it only logs", async () => {
    for (const url of ["/cu", "/mat", "/x.php", "/robots.txt", "/khong-co/trang", "/form.md"]) {
      expect((await app.get(url)).headers.get("x-elc-route"), url).toBeNull();
    }
  });

  it("keeps one stream per process", () => {
    expect(go.connections()).toBe(1);
  });

  it("gives a static file no cookie, ad click or not", async () => {
    const response = await app.get("/file.svg?gclid=1");
    expect([response.status, response.headers.get("set-cookie"), response.headers.get("vary")]).toEqual([
      200,
      null,
      "Accept-Encoding",
    ]);
  });

  it("sends a visitor without a session to /login as before", async () => {
    const response = await app.get("/admin");
    expect([response.status, response.headers.get("location")]).toEqual([307, "/login"]);
  });

  it("serves Markdown behind https and behind http", async () => {
    for (const headers of [{ "x-forwarded-proto": "https" }, { "x-forwarded-proto": "http" }] as Record<string, string>[]) {
      const response = await app.raw("/form.md", { host: "dienmayelc.com.vn", ...headers });
      expect([response.status, response.headers["content-type"]], JSON.stringify(headers)).toEqual([
        200,
        "text/markdown; charset=utf-8",
      ]);
    }
  });

  it("uses a new table without a restart", async () => {
    go.push("v2", moved("/moi-hon"));
    expect((await app.waitForVersion("v2", "/cu")).target).toBe("/moi-hon");
  });

  it("keeps serving and keeps the last table while the API is away, then reconnects", async () => {
    await go.down();
    expect((await app.get("/robots.txt")).status).toBe(200);
    expect((await app.logged("/cu"))[0]).toMatchObject({ version: "v2", target: "/moi-hon" });
    go.push("v3", moved("/moi-nhat"));
    await go.up();
    expect((await app.waitForVersion("v3", "/cu")).target).toBe("/moi-nhat");
  });
});

describe("routing client starts with the server (elc-temp#97)", () => {
  it("connects to the stream before any request, and only once after one", async () => {
    const go = await startFakeGo();
    go.push("v1", ROWS);
    const app = await startApp({ GO_API_URL: go.url });
    try {
      for (let i = 0; go.connections() === 0 && i < 50; i++) await pause(100);
      expect(go.connections()).toBe(1);
      await app.waitForVersion("v1", "/cu");
      await app.get("/robots.txt");
      expect(go.connections()).toBe(1);
    } finally {
      await app.stop();
      await go.down();
    }
  });

  it("does not connect with ROUTING=off, with or without requests", async () => {
    const go = await startFakeGo();
    const app = await startApp({ GO_API_URL: go.url, ROUTING: "off" });
    try {
      await app.get("/robots.txt");
      await pause(1500);
      expect(go.connections()).toBe(0);
    } finally {
      await app.stop();
      await go.down();
    }
  });

  it("starts and does not connect without GO_API_URL", async () => {
    const app = await startApp({ GO_API_URL: "" });
    try {
      expect((await app.get("/robots.txt")).status).toBe(200);
    } finally {
      await app.stop();
    }
  });
});

describe("routing without a table", () => {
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

const root = path.resolve(__dirname, "../..");

/** Every path `app/` serves without a parameter, read from the source tree. */
function staticPagesInSource(directory = path.join(root, "app"), url = ""): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      if (/^[[_]/.test(entry.name)) return [];
      const segment = entry.name.startsWith("(") ? "" : `/${entry.name}`;
      return staticPagesInSource(path.join(directory, entry.name), url + segment);
    }
    if (/^(page|route)\.tsx?$/.test(entry.name)) return [url || "/"];
    if (entry.name === "robots.ts") return [`${url}/robots.txt`];
    if (/^(favicon\.ico|icon\.svg|opengraph-image\.png|twitter-image\.png)$/.test(entry.name)) return [`${url}/${entry.name}`];
    return [];
  });
}

const publicFiles = () =>
  readdirSync(path.join(root, "public"), { recursive: true, encoding: "utf8" })
    .filter((name) => statSync(path.join(root, "public", name)).isFile())
    .map((name) => `/${name}`);

describe("routing, ROUTING=enforce", () => {
  const pages = staticPagesInSource();
  const files = publicFiles();
  // Left out by the matcher, so the router never sees it.
  const everything = [...pages, ...files].filter((url) => url !== "/api/inquiries/files" && !url.startsWith("/agent-md"));
  const rows: Rows = { ...ROWS, gone: ["/mat", ...everything] };
  let go: Go;
  let app: App;
  let off: App;

  beforeAll(async () => {
    go = await startFakeGo();
    go.push("v1", rows);
    app = await startApp({ GO_API_URL: go.url, ROUTING: "enforce" });
    off = await startApp({ GO_API_URL: go.url, ROUTING: "off" });
    await app.waitForVersion("v1", "/cu");
  });
  afterAll(async () => {
    await app?.stop();
    await off?.stop();
    await go?.down();
  });

  it("answers 308 with the query and a short cache", async () => {
    const response = await app.get("/cu?gclid=1");
    expect([response.status, response.headers.get("location"), response.headers.get("cache-control")]).toEqual([
      308,
      "/moi?gclid=1",
      "public, max-age=300",
    ]);
  });

  it("says why on every answer: x-elc-route has the decision, the rule and the table", async () => {
    const wanted: [string, Record<string, string>, number, string][] = [
      ["/cu?gclid=1&email=a@b.vn", {}, 308, "308;redirect;v=v1"],
      ["/mat", {}, 410, "410;gone;v=v1"],
      ["/mat.md", {}, 410, "410;gone;v=v1"],
      ["/mat", { accept: "text/markdown" }, 410, "410;gone;v=v1"],
      ["/x.php?token=abc", {}, 404, "404;probe;v=v1"],
      // Let through: the page, or Next's own 404, carries the note.
      ["/robots.txt", {}, 200, "pass;static;v=v1"],
      ["/form.md", {}, 200, "pass;static;v=v1"],
      ["/khong-co/trang", {}, 404, "pass;unknown;v=v1"],
      ["/moi", {}, 404, "pass;live;v=v1"],
    ];
    for (const [url, headers, status, note] of wanted) {
      const response = await app.get(url, headers);
      await response.arrayBuffer();
      expect([response.status, response.headers.get("x-elc-route")], url).toEqual([status, note]);
    }
    const external = await app.raw("/agent-md/gone", { host: "dienmayelc.com.vn" });
    expect([external.status, external.headers["x-elc-route"]]).toEqual([404, "404;hidden;v=-"]);
    // The header is the whole of what a visitor learns: no path, no query.
    const moved = await app.get("/cu?gclid=1&email=a@b.vn");
    expect(moved.headers.get("x-elc-route")).not.toMatch(/gclid|email|cu/);
  });

  it("tells a path that cannot be decoded apart from an unknown one", async () => {
    const response = await app.get("/%E0%A4%A?x=1");
    expect([response.status, response.headers.get("x-elc-route")]).toEqual([400, "400;bad-encoding;v=v1"]);
  });

  it("changes nothing but x-elc-route on what it lets through", async () => {
    const requests: [string, Record<string, string>?][] = [
      ["/robots.txt"],
      ["/robots.txt?gclid=1"],
      ["/form.md"],
      ["/form.md?gclid=1"],
      ["/form", { accept: "text/markdown" }],
      ["/admin"],
      ["/khong-co/trang"],
      ["/khong-co/trang?gclid=1"],
      ["/file.svg?gclid=1"],
      ["/%E0%A4%A"],
    ];
    for (const [url, headers] of requests) {
      // Whole response: status, Vary, Cache-Control, cookies, body.
      await snapshot(app, url, headers);
      await snapshot(off, url, headers);
      const enforced = await snapshot(app, url, headers, ["x-elc-route"]);
      expect(enforced, url).toEqual(await snapshot(off, url, headers));
    }
    // The snapshot is not empty: a tracked click still sets its cookie, and the markdown twin still varies on Accept.
    const tracked = await snapshot(app, "/robots.txt?gclid=1", undefined, ["x-elc-route"]);
    expect(tracked.headers.map(([name]) => name)).toContain("set-cookie");
    const twin = await snapshot(app, "/form.md", undefined, ["x-elc-route"]);
    expect(twin.headers.find(([name]) => name === "vary")?.[1]).toContain("Accept");
  });

  it("writes the same decision to the log, with dryRun false and the rule", async () => {
    const lines = await app.logged("/cu?gclid=1");
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ path: "/cu", decision: 308, rule: "redirect", target: "/moi?gclid=1", version: "v1", dryRun: false });
    expect((await app.logged("/mat"))[0]).toMatchObject({ decision: 410, rule: "gone", dryRun: false });
    expect((await app.logged("/x.php"))[0]).toMatchObject({ decision: 404, rule: "probe", dryRun: false });
    // Paths let through stay out of the log.
    expect(await app.logged("/khong-co/trang")).toEqual([]);
  });

  it("answers 410 in HTML, and in Markdown to the twin or a client that asks", async () => {
    const wanted: [string, Record<string, string>, string][] = [
      ["/mat", {}, "text/html"],
      ["/mat.md", {}, "text/markdown"],
      ["/mat", { accept: "text/markdown" }, "text/markdown"],
    ];
    for (const [url, headers, type] of wanted) {
      const response = await app.get(url, headers);
      expect([response.status, response.headers.get("cache-control")], url).toEqual([410, "no-store"]);
      // Next adds Accept-Encoding when it compresses.
      expect(response.headers.get("vary")?.split(", "), url).toContain("Accept");
      expect(response.headers.get("content-type"), url).toContain(type);
    }
  });

  it("answers a probe with a short 404, and leaves unknown paths to Next", async () => {
    const probe = await app.get("/x.php");
    expect([probe.status, await probe.text()]).toEqual([404, "404 Not Found"]);
    for (const url of ["/khong-co/trang", "/MAT"]) {
      const response = await app.get(url);
      expect(response.status, url).not.toBe(410);
      expect(await response.text(), url).not.toBe("404 Not Found");
    }
    expect((await app.get("/khong-co/trang")).status).toBe(404);
  });

  it("hides /agent-md from outside and still serves Markdown", async () => {
    expect((await app.raw("/agent-md/gone", { host: "dienmayelc.com.vn" })).status).toBe(404);
    for (const proto of ["https", "http"]) {
      const response = await app.raw("/form.md", { host: "dienmayelc.com.vn", "x-forwarded-proto": proto });
      expect(response.status, proto).toBe(200);
    }
  });

  it("never gives 410 to a static page of app/ or a file of public/", async () => {
    expect(pages).toContain("/san-pham");
    expect(files.length).toBeGreaterThan(5);
    for (const url of everything) {
      const response = await app.get(encodeURI(url));
      await response.arrayBuffer();
      expect(response.status, url).not.toBe(410);
    }
    for (const url of files) expect((await app.get(encodeURI(url))).status, url).toBe(200);
  }, 120_000);

  it("passes everything with ROUTING=off", async () => {
    for (const url of ["/cu", "/mat", "/mat.md", "/x.php"]) {
      expect([308, 410], url).not.toContain((await off.get(url)).status);
    }
    expect(off.decisions()).toEqual([]);
  });

  it("has no probe pattern that hits a route, a content slug or a public file of the build", () => {
    const statics = loadStaticRoutes(path.join(root, ".next/standalone"), path.join(root, "public"))!;
    const slugs = ["/abc", "/san-pham/abc", "/dich-vu/abc", "/du-an/abc", "/tin-tuc/abc", "/thong-tin/abc"];
    for (const url of [...statics.list, ...slugs]) expect(isProbe(routeKey(url)), url).toBe(false);
    for (const url of pages) expect(statics.has(routeKey(url)), url).toBe(true);
  });

  it("only ever answers one of the two tables while they swap under load", async () => {
    let running = true;
    const swap = (async () => {
      for (let i = 0; running; i++) {
        go.push(`swap-${i}`, moved(i % 2 ? "/moi" : "/moi-hon"));
        await pause(5);
      }
    })();
    await pause(100);
    const answers = await Promise.all(
      Array.from({ length: 50 }, async () => {
        const response = await app.get("/cu");
        return `${response.status} ${response.headers.get("location")}`;
      }),
    );
    running = false;
    await swap;
    for (const answer of answers) expect(["308 /moi", "308 /moi-hon"]).toContain(answer);
  });
});

describe("routing when things fail", () => {
  const made: string[] = [];
  const snapshotFile = () => {
    const directory = mkdtempSync(path.join(tmpdir(), "elc-table-"));
    made.push(directory);
    return path.join(directory, "table.json");
  };
  afterAll(() => made.forEach((directory) => rmSync(directory, { recursive: true, force: true })));

  it("gives no 410 with neither the API nor a saved table", async () => {
    const go = await startFakeGo();
    await go.down();
    const app = await startApp({ GO_API_URL: go.url, ROUTING: "enforce", ROUTING_SNAPSHOT: snapshotFile() });
    try {
      for (const url of ["/mat", "/cu", "/x.php"]) expect([308, 410], url).not.toContain((await app.get(url)).status);
    } finally {
      await app.stop();
    }
  });

  it("restarts from the saved table while the API is away", async () => {
    const go = await startFakeGo();
    go.push("v1", ROWS);
    const env = { GO_API_URL: go.url, ROUTING: "enforce", ROUTING_SNAPSHOT: snapshotFile() };
    const first = await startApp(env);
    try {
      await first.waitForVersion("v1", "/cu");
      for (let i = 0; !existsSync(env.ROUTING_SNAPSHOT) && i < 50; i++) await pause(100);
    } finally {
      await first.stop();
    }
    await go.down();
    const second = await startApp(env);
    try {
      expect((await second.get("/cu")).status).toBe(308);
      expect((await second.get("/mat")).status).toBe(410);
    } finally {
      await second.stop();
    }
  });

  it("decides at once from the saved table while the API hangs", async () => {
    const go = await startFakeGo({ hang: true });
    const file = snapshotFile();
    writeFileSync(file, JSON.stringify({ version: "disk", redirects: [], live: [], gone: ["/mat"] }));
    const app = await startApp({ GO_API_URL: go.url, ROUTING: "enforce", ROUTING_SNAPSHOT: file });
    try {
      const started = Date.now();
      expect((await app.get("/mat")).status).toBe(410);
      expect(Date.now() - started).toBeLessThan(2000);
    } finally {
      await app.stop();
      await go.down();
    }
  });

  it("keeps the saved table whole with two processes writing it", async () => {
    const go = await startFakeGo();
    go.push("v0", ROWS);
    const file = snapshotFile();
    const env = { GO_API_URL: go.url, ROUTING_SNAPSHOT: file };
    const apps = [await startApp(env), await startApp(env)];
    try {
      for (const app of apps) await app.waitForVersion("v0", "/cu");
      const many = Array.from({ length: 2000 }, (_, i) => `/trang-${i}`);
      for (let i = 1; i <= 50; i++) {
        go.push(`v${i}`, { ...ROWS, live: [...ROWS.live!, ...many] });
        await pause(10);
        if (existsSync(file)) expect(parseTable(readFileSync(file, "utf8"))).toHaveProperty("table");
      }
      for (const app of apps) await app.waitForVersion("v50", "/cu");
      // Each process writes in its own queue, so an older write can still be waiting when memory is
      // already at v50. Wait for the file to catch up instead of a fixed pause.
      for (let i = 0; i < 100; i++) {
        const saved = parseTable(readFileSync(file, "utf8"));
        if ("table" in saved && saved.table.version === "v50") break;
        await pause(100);
      }
      expect(parseTable(readFileSync(file, "utf8"))).toHaveProperty("table.version", "v50");
      expect(readdirSync(path.dirname(file))).toEqual(["table.json"]);
    } finally {
      for (const app of apps) await app.stop();
      await go.down();
    }
  });
});
