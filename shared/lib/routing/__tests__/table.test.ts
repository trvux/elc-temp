// @vitest-environment node
import { describe, expect, it } from "vitest";
import { matchRedirect, parseTable, routeKey, type RoutingTable } from "../table";

const table = (...rows: [string, string][]): RoutingTable => {
  const parsed = parseTable(
    JSON.stringify({ version: "v1", redirects: rows.map(([from, to]) => ({ from, to })) }),
  );
  if (!parsed) throw new Error("bad test table");
  return parsed;
};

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
  it("rejects anything that is not a routing table", () => {
    for (const bad of [
      "not json",
      '"x"',
      "null",
      "{}",
      '{"version":1,"redirects":[]}',
      '{"version":"v"}',
      '{"version":"v","redirects":[{"from":"/a"}]}',
      '{"version":"v","redirects":[null]}',
    ]) {
      expect(parseTable(bad), bad).toBeNull();
    }
  });

  it("accepts an empty table", () => {
    expect(parseTable('{"version":"v","redirects":[]}')?.redirects.size).toBe(0);
  });

  it("keeps the first of two rows with one key", () => {
    expect(table(["/á", "/first"], ["/á", "/second"]).redirects.get("/á")).toBe("/first");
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
