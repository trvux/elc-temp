import { describe, expect, it } from "vitest";

import type { SearchTerm } from "../../domain";
import { buildSearchTermList, parseSearchTermParams, searchTermHref } from "../searchTermList";

const t = (term: string, zeroResults: number): SearchTerm => ({
  term,
  pagePath: "/san-pham",
  searches: 5,
  zeroResults,
  lastResults: 0,
  lastAt: "2026-12-01T00:00:00Z",
});

describe("parseSearchTermParams", () => {
  it("mặc định: tất cả", () => {
    expect(parseSearchTermParams({})).toEqual({ zeroOnly: false });
  });
  it("?ra0=1: chỉ có lần ra 0", () => {
    expect(parseSearchTermParams({ ra0: "1" })).toEqual({ zeroOnly: true });
  });
});

describe("searchTermHref", () => {
  it("chỉ ghi tham số khác mặc định", () => {
    expect(searchTermHref({ zeroOnly: false })).toBe("/admin/search-terms");
    expect(searchTermHref({ zeroOnly: true })).toBe("/admin/search-terms?ra0=1");
  });
});

describe("buildSearchTermList", () => {
  const data = [t("a", 0), t("b", 2), t("c", 1)];
  it("đếm cả hai nhóm và lọc theo ra 0", () => {
    const all = buildSearchTermList(data, { zeroOnly: false });
    expect(all.rows).toHaveLength(3);
    expect(all.counts).toEqual({ all: 3, zero: 2 });
    expect(buildSearchTermList(data, { zeroOnly: true }).rows.map((r) => r.term)).toEqual(["b", "c"]);
  });
});
