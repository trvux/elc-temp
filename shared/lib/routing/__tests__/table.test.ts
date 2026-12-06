// @vitest-environment node
import { describe, expect, it } from "vitest";
import { matchRedirect, parseTable, routeKey, type RoutingTable } from "../table";

type Rows = { redirects?: [string, string][]; live?: string[]; gone?: string[] };

const json = ({ redirects = [], live = [], gone = [] }: Rows) =>
  JSON.stringify({ version: "v1", redirects: redirects.map(([from, to]) => ({ from, to })), live, gone });

const parsed = (rows: Rows) => {
  const result = parseTable(json(rows));
  if ("error" in result) throw new Error(result.error);
  return result;
};

const table = (...redirects: [string, string][]): RoutingTable => parsed({ redirects }).table;

describe("routeKey", () => {
  it("gives every encoding of a path one key", () => {
    for (const path of ["/%C3%A1", "/%c3%a1", "/á", "/á", "/a%CC%81"]) {
      expect(routeKey(path)).toBe("/á");
    }
  });

  it("keeps an encoded slash", () => {
    expect(routeKey("/a%2fb")).toBe("/a%2Fb");
    expect(routeKey("/a%2Fb")).toBe("/a%2Fb");
    expect(routeKey("/a%2fb")).not.toBe(routeKey("/a/b"));
  });

  it("never throws on a broken escape, and still decodes the good ones around it", () => {
    for (const path of ["/%zz", "/%", "/%E0%A4%A"]) expect(typeof routeKey(path)).toBe("string");
    expect(routeKey("/%zz")).toBe("/%zz");
    expect(routeKey("/%C3%A1%zz")).toBe("/á%zz");
    expect(routeKey("/%FF%C3%A1")).toBe("/%FFá");
  });

  it("drops trailing slashes", () => {
    expect(routeKey("/a/")).toBe("/a");
    expect(routeKey("/a//")).toBe("/a");
    expect(routeKey("/")).toBe("/");
  });
});

describe("parseTable", () => {
  const full = { version: "v", redirects: [], live: [], gone: [] };

  it("rejects broken JSON", () => {
    for (const bad of ["not json", "{", '"x"', "null"]) expect(parseTable(bad), bad).toHaveProperty("error");
  });

  it("rejects a table missing version, redirects, live or gone", () => {
    for (const field of ["version", "redirects", "live", "gone"]) {
      expect(parseTable(JSON.stringify({ ...full, [field]: undefined })), field).toHaveProperty("error");
    }
    expect(parseTable(JSON.stringify({ ...full, version: 1 }))).toHaveProperty("error");
  });

  it("rejects a row of the wrong type", () => {
    for (const bad of [{ live: [1] }, { gone: [null] }, { redirects: [{ from: "/a" }] }, { redirects: [null] }]) {
      expect(parseTable(JSON.stringify({ ...full, ...bad })), JSON.stringify(bad)).toHaveProperty("error");
    }
  });

  it("accepts an empty table", () => {
    expect(parsed({}).table.redirects.size).toBe(0);
  });

  it("rejects one redirect key with two targets", () => {
    const result = parseTable(json({ redirects: [["/\u00e1", "/b"], ["/a\u0301", "/c"]] }));
    expect(result).toHaveProperty("error");
    expect((result as { error: string }).error).toContain("/\u00e1");
  });

  it("accepts one when two spellings share a target", () => {
    const { table, conflicts } = parsed({
      redirects: [["/\u00e1", "/m\u00e1y?k=1"], ["/a\u0301", "/m%C3%A1y/?k=1"]],
    });
    expect(table.redirects.size).toBe(1);
    expect(conflicts).toEqual([]);
  });

  it("compares external targets as written", () => {
    expect(parseTable(json({ redirects: [["/a", "https://x.vn/p"], ["/a/", "https://x.vn/p/"]] }))).toHaveProperty(
      "error",
    );
  });

  it("accepts a key listed twice in live or in gone", () => {
    const { table, conflicts } = parsed({ live: ["/\u00e1", "/a\u0301"], gone: ["/g", "/g/"] });
    expect([...table.live]).toEqual(["/\u00e1"]);
    expect([...table.gone]).toEqual(["/g"]);
    expect(conflicts).toEqual([]);
  });

  it("lets live beat redirect beat gone, and reports the key", () => {
    const { table, conflicts } = parsed({
      live: ["/lr", "/lg"],
      redirects: [["/lr", "/x"], ["/rg", "/x"]],
      gone: ["/lg", "/rg"],
    });
    expect([...table.live].sort()).toEqual(["/lg", "/lr"]);
    expect([...table.redirects.keys()]).toEqual(["/rg"]);
    expect(table.gone.size).toBe(0);
    expect(conflicts.sort()).toEqual(["/lg", "/lr", "/rg"]);
  });

  it("ignores the redirects of a live key even when their targets differ", () => {
    expect(parsed({ live: ["/a"], redirects: [["/a", "/b"], ["/a/", "/c"]] }).conflicts).toEqual(["/a"]);
  });

  it("keeps case", () => {
    const { table } = parsed({ live: ["/A"], gone: ["/a"] });
    expect([table.live.has("/A"), table.gone.has("/a")]).toEqual([true, true]);
  });
});

describe("matchRedirect", () => {
  it("matches an NFD row with an NFC request, encoded or not", () => {
    const t = table(["/á", "/b"]);
    expect(matchRedirect(t, "/%C3%A1", "")).toBe("/b");
    expect(matchRedirect(t, "/á/", "")).toBe("/b");
  });

  it("keeps the query", () => {
    expect(matchRedirect(table(["/a", "/b"]), "/a/", "?x=1&y=%20")).toBe("/b?x=1&y=%20");
  });

  it("merges the query into a target that has one", () => {
    expect(matchRedirect(table(["/a", "/b?k=1#h"]), "/a", "?x=2")).toBe("/b?k=1&x=2#h");
  });

  it("follows a Markdown twin to the target's twin", () => {
    const t = table(["/a", "/b"], ["/c", "/"]);
    expect(matchRedirect(t, "/a.md", "")).toBe("/b.md");
    expect(matchRedirect(t, "/c.md", "")).toBe("/index.md");
  });

  it("leaves a target that has no twin as it is", () => {
    const t = table(["/a", "https://x.vn/p"], ["/c", "/d?k=1"]);
    expect(matchRedirect(t, "/a.md", "")).toBe("https://x.vn/p");
    expect(matchRedirect(t, "/c.md", "")).toBe("/d?k=1");
  });

  it("prefers the twin's own row", () => {
    expect(matchRedirect(table(["/a", "/b"], ["/a.md", "/z.md"]), "/a.md", "")).toBe("/z.md");
  });

  it("ignores a row that normalises into a loop", () => {
    expect(matchRedirect(table(["/á", "/á"]), "/á", "")).toBeNull();
    expect(matchRedirect(table(["/á", "/%C3%A1/?k=1"]), "/á", "")).toBeNull();
  });

  it("returns null for a path that is not in the table", () => {
    expect(matchRedirect(table(["/a", "/b"]), "/khac", "")).toBeNull();
    expect(matchRedirect(table(["/a", "/b"]), "/khac.md", "")).toBeNull();
  });
});
