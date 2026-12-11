import { describe, expect, it } from "vitest";

import { NEW_ID, parseRedirectListParams, redirectListHref } from "../redirectList";

const base = { source: null, q: "", page: 1, tab: "list" as const, id: null };

describe("parseRedirectListParams", () => {
  it("mặc định", () => {
    expect(parseRedirectListParams({})).toEqual(base);
  });
  it("đọc tham số hợp lệ, bỏ giá trị lạ", () => {
    expect(
      parseRedirectListParams({ nguon: "auto", q: " ab ", trang: "3", tab: "phien-ban", id: "x1" }),
    ).toEqual({ source: "auto", q: "ab", page: 3, tab: "versions", id: "x1" });
    expect(parseRedirectListParams({ nguon: "bậy", trang: "0", tab: "?" })).toEqual(base);
    expect(parseRedirectListParams({ id: NEW_ID }).id).toBe(NEW_ID);
  });
});

describe("redirectListHref", () => {
  it("chỉ ghi tham số khác mặc định", () => {
    expect(redirectListHref(base)).toBe("/admin/redirects");
    expect(redirectListHref(base, { tab: "versions" })).toBe("/admin/redirects?tab=phien-ban");
  });
  it("đổi nguồn hoặc tìm thì về trang 1 và đóng chi tiết", () => {
    const cur = { ...base, page: 4, id: "x" };
    expect(redirectListHref(cur, { source: "manual" })).toBe("/admin/redirects?nguon=manual");
    expect(redirectListHref(cur, { q: "a" })).toBe("/admin/redirects?q=a");
    expect(redirectListHref(cur, { page: 5 })).toBe("/admin/redirects?trang=5&id=x");
  });
});
