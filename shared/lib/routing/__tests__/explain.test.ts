// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { decide } from "../decide";
import { explain, hiddenRows, MATCHER_SKIPS, skippedByMatcher, unreachedRows } from "../explain";
import { buildStaticRoutes } from "../static-routes";
import { parseTable } from "../table";

const statics = buildStaticRoutes(["/", "/gioi-thieu", "/admin/urls"], ["/robots.txt"]);
const parsed = parseTable(
  JSON.stringify({
    version: "v7",
    redirects: [
      { from: "/cu", to: "/moi" },
      { from: "/hong", to: "/khong-co" },
      { from: "/robots.txt", to: "/moi" },
      { from: "/images/cu.png", to: "/moi" },
    ],
    live: ["/moi", "/gioi-thieu", "/brands/daikin"],
    gone: ["/mat", "/admin/urls", "/gioi-thieu.md"],
  }),
);
if ("error" in parsed) throw new Error(parsed.error);
const table = parsed.table;
const check = (input: string, accept: string | null = null) => explain(table, statics, input, accept);

describe("explain: the URL check box", () => {
  it("gives exactly the verdict of the Proxy's decide()", () => {
    for (const url of ["/cu?a=1", "/hong", "/mat", "/mat.md", "/moi", "/gioi-thieu", "/la", "/x.php"]) {
      const [pathname, query] = url.split("?");
      expect(check(url).verdict, url).toEqual(decide(table, statics, pathname, query ? `?${query}` : "", null));
    }
  });

  it("names the row and its list", () => {
    expect(check("/cu")).toMatchObject({ row: { key: "/cu", list: "redirect", target: "/moi" }, version: "v7" });
    expect(check("/mat")).toMatchObject({ row: { key: "/mat", list: "gone" } });
    expect(check("/moi")).toMatchObject({ row: { key: "/moi", list: "live" } });
    expect(check("/mat.md")).toMatchObject({ row: { key: "/mat", list: "gone" } });
  });

  it("says Next decides when there is no row", () => {
    const result = check("/khong-co-dong");
    expect(result.row).toBeNull();
    expect(result.reason).toContain("Next quyết");
  });

  it("explains every outcome in words, with the row", () => {
    expect(check("/cu").reason).toContain("/moi");
    expect(check("/hong").reason).toContain("/khong-co");
    expect(check("/mat").reason).toContain("gone");
    expect(check("/x.php").reason).toContain("dò quét");
    expect(check("/gioi-thieu").reason).toContain("che");
    expect(check("/").reason).toContain("route của code");
  });

  it("takes a full URL, a path without a slash, and keeps the query", () => {
    expect(check("https://dienmayelc.com.vn/cu?gclid=1").verdict).toEqual({ decision: 308, target: "/moi?gclid=1" });
    expect(check("cu").verdict).toEqual({ decision: 308, target: "/moi" });
    expect(check("  /cu  ").path).toBe("/cu");
  });

  it("honours Accept for a 410", () => {
    expect(check("/mat", "text/markdown").verdict).toEqual({ decision: 410, markdown: true });
  });

  it("says when the Proxy never sees the path", () => {
    const result = check("/images/cu.png");
    expect(result.skipped).toBe(true);
    expect(result.reason).toContain("không chạy");
  });

  it("keeps a path that starts with two slashes as a path", () => {
    expect(check("//cu").path).toBe("//cu");
    expect(check("//cu").verdict).toEqual({ decision: "pass", reason: "unknown" });
  });

  it("says the Proxy hides /agent-md from visitors", () => {
    expect(check("/agent-md/gone").reason).toContain("/agent-md");
  });

  it("refuses what is not a path", () => {
    expect(() => check("")).toThrow();
    expect(() => check("https://")).toThrow();
  });
});

describe("rows that no request reaches", () => {
  it("lists rows a static route hides, live rows of pages included", () => {
    expect(hiddenRows(table, statics)).toEqual([
      { key: "/gioi-thieu", list: "live" },
      { key: "/robots.txt", list: "redirect" },
      { key: "/admin/urls", list: "gone" },
      { key: "/gioi-thieu.md", list: "gone" },
    ]);
  });

  it("lists rows the Proxy matcher skips", () => {
    expect(unreachedRows(table)).toEqual([
      { key: "/brands/daikin", list: "live" },
      { key: "/images/cu.png", list: "redirect" },
    ]);
  });
});

// Read as text: importing proxy.ts pulls in the whole session stack.
const source = readFileSync(path.join(process.cwd(), "proxy.ts"), "utf8");
const written = /matcher:\s*\[[^"]*"([^"]+)"/.exec(source)?.[1] ?? "";

describe("matcher skips", () => {
  const matcher = new RegExp(`^${written}$`);
  const samples = [
    "/",
    "/_next/static/a.js",
    "/images/a.png",
    "/imagesx",
    "/logo/a.svg",
    "/brands/x",
    "/fonts/a.woff2",
    "/api/inquiries/files",
    "/api/inquiries/files/1",
    "/api/inquiries",
    "/san-pham",
    "/x/images/a",
  ];

  it("match the matcher of proxy.ts", () => {
    for (const url of samples) expect(skippedByMatcher(url), url).toBe(!matcher.test(url));
  });

  it("are the prefixes written in proxy.ts", () => {
    const group = /\(\?!([^)]*)\)/.exec(written)?.[1];
    expect(group?.split("|").map((p) => `/${p}`)).toEqual([...MATCHER_SKIPS]);
  });
});
