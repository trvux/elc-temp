// @vitest-environment node
import { describe, expect, it } from "vitest";
import { decide, isProbe, shadowed } from "../decide";
import { buildStaticRoutes } from "../static-routes";
import { parseTable } from "../table";

const statics = buildStaticRoutes(["/", "/san-pham", "/robots.txt", "/gioi-thieu"], ["/logo/a.svg", "/key.txt"]);

type Rows = { redirects?: [string, string][]; live?: string[]; gone?: string[] };
const table = ({ redirects = [], live = [], gone = [] }: Rows) => {
  const result = parseTable(
    JSON.stringify({ version: "v1", redirects: redirects.map(([from, to]) => ({ from, to })), live, gone }),
  );
  if ("error" in result) throw new Error(result.error);
  return result.table;
};

const on = (rows: Rows, url: string, accept: string | null = null) => {
  const [pathname, query] = url.split("?");
  return decide(table(rows), statics, pathname, query === undefined ? "" : `?${query}`, accept);
};
const to = (target: string) => ({ decision: 308, target });
const gone = (markdown = false) => ({ decision: 410, markdown });
const pass = (reason: string) => ({ decision: "pass", reason });
const lost = (wanted: string) => ({ decision: "pass", reason: "target-not-found", wanted });

describe("decide: static routes", () => {
  it("opens a page, a public file and a metadata route whatever the table says", () => {
    const rows: Rows = { redirects: [["/gioi-thieu", "/san-pham"], ["/logo/a.svg", "/san-pham"]], gone: ["/robots.txt", "/key.txt"] };
    for (const url of ["/gioi-thieu", "/logo/a.svg", "/robots.txt", "/key.txt"]) {
      expect(on(rows, url), url).toEqual(pass("static"));
    }
  });

  it("does not let a row on a static page take its Markdown twin", () => {
    const rows: Rows = { redirects: [["/san-pham", "/gioi-thieu"]], gone: ["/gioi-thieu"] };
    expect(on(rows, "/san-pham.md")).toEqual(pass("static"));
    expect(on(rows, "/gioi-thieu.md")).toEqual(pass("static"));
    expect(on(rows, "/index.md")).toEqual(pass("static"));
  });

  it("reports the rows a static route hides", () => {
    expect(shadowed(table({ redirects: [["/san-pham", "/x"], ["/cu", "/x"]], gone: ["/key.txt"] }), statics)).toEqual([
      "/san-pham",
      "/key.txt",
    ]);
  });
});

describe("decide: redirects", () => {
  const live = ["/moi", "/má"];

  it("redirects to a live page and keeps the query", () => {
    expect(on({ redirects: [["/cu", "/moi"]], live }, "/cu/?gclid=1")).toEqual(to("/moi?gclid=1"));
  });

  it("redirects to a static page and to another site", () => {
    expect(on({ redirects: [["/cu", "/gioi-thieu"]] }, "/cu")).toEqual(to("/gioi-thieu"));
    expect(on({ redirects: [["/cu", "https://x.vn/p"]] }, "/cu")).toEqual(to("https://x.vn/p"));
  });

  it("finds the target under any spelling, query and fragment included", () => {
    for (const target of ["/m%C3%A1", "/má", "/moi?k=1#h", "/moi/"]) {
      expect(on({ redirects: [["/cu", target]], live }, "/cu")).toEqual(to(target));
    }
  });

  it("does not redirect to a page that is gone, unknown or the source itself", () => {
    expect(on({ redirects: [["/cu", "/mat"]], gone: ["/mat"] }, "/cu")).toEqual(lost("/mat"));
    expect(on({ redirects: [["/cu", "/la"]] }, "/cu")).toEqual(lost("/la"));
    expect(on({ redirects: [["/á", "/%C3%A1"]] }, "/á")).toEqual(lost("/%C3%A1"));
  });

  it("sends a Markdown twin to the target's twin", () => {
    const rows: Rows = { redirects: [["/cu", "/moi"], ["/nha", "/"], ["/ngoai", "https://x.vn/p"], ["/q", "/moi?k=1"]], live };
    expect(on(rows, "/cu.md")).toEqual(to("/moi.md"));
    expect(on(rows, "/nha.md")).toEqual(to("/index.md"));
    expect(on(rows, "/ngoai.md")).toEqual(to("https://x.vn/p"));
    expect(on(rows, "/q.md")).toEqual(to("/moi?k=1"));
  });

  it("prefers the twin's own row, and accepts a Markdown target of a live page", () => {
    expect(on({ redirects: [["/cu", "/moi"], ["/cu.md", "/má.md"]], live }, "/cu.md")).toEqual(to("/má.md"));
  });
});

describe("decide: gone, live and unknown", () => {
  it("answers 410, in Markdown for a twin or a client that asks", () => {
    expect(on({ gone: ["/mat"] }, "/mat")).toEqual(gone());
    expect(on({ gone: ["/mat"] }, "/mat.md")).toEqual(gone(true));
    expect(on({ gone: ["/mat"] }, "/mat", "text/markdown")).toEqual(gone(true));
    expect(on({ gone: ["/mat"] }, "/mat", "text/html,*/*")).toEqual(gone());
  });

  it("passes a live page and its twin", () => {
    expect(on({ live: ["/song"] }, "/song")).toEqual(pass("live"));
    expect(on({ live: ["/song"] }, "/song.md")).toEqual(pass("live"));
  });

  it("passes a path that is not in the table, uppercase included, even with no live row", () => {
    expect(on({ gone: ["/mat"] }, "/MAT")).toEqual(pass("unknown"));
    expect(on({}, "/trang-dang-ban")).toEqual(pass("unknown"));
  });

  it("never throws on a broken path", () => {
    for (const url of ["/%zz", "/%E0%A4%A", "/a%2Fb", "/.md"]) expect(on({}, url), url).toEqual(pass("unknown"));
  });
});

describe("decide: probes", () => {
  const probes = ["/x.php", "/.env", "/a/.git/config", "/wp-login", "/WP-admin/x"];

  it("answers a short 404 to a scanner's path", () => {
    for (const url of probes) expect(on({}, url), url).toEqual({ decision: 404 });
  });

  it("lets a row win over the pattern", () => {
    expect(on({ live: ["/wp-login"] }, "/wp-login")).toEqual(pass("live"));
    expect(on({ gone: ["/x.php"] }, "/x.php")).toEqual(gone());
    expect(on({ redirects: [["/x.php", "/gioi-thieu"]] }, "/x.php")).toEqual(to("/gioi-thieu"));
  });

  it("leaves .well-known, key files and ordinary slugs alone", () => {
    for (const key of ["/.well-known/x.php", "/5526e838bca84144ad7c1a84f3eb7d82.txt", "/san-pham/wp-100", "/environment"]) {
      expect(isProbe(key), key).toBe(false);
    }
  });
});
