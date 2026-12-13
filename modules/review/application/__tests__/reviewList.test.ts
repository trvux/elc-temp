import { describe, expect, it } from "vitest";

import type { AdminReview } from "../../domain";
import { buildReviewList, PAGE_SIZE, parseReviewListParams, reviewListHref } from "../reviewList";

const r = (o: Partial<AdminReview>): AdminReview => ({
  id: "1", rating: 5, comment: "tốt", reviewerName: "An", reviewerPhone: "0900", productId: "p1",
  productName: "Máy lạnh Daikin", productSlug: "daikin", isPublished: true, createdAt: "2026-12-01T00:00:00Z", ...o,
});

describe("parseReviewListParams", () => {
  it("reads known values and drops unknown ones", () => {
    expect(parseReviewListParams({ q: " an ", sao: "thap", hien: "an", trang: "3", id: "x" })).toEqual({
      q: "an", stars: "low", visibility: "hidden", page: 3, id: "x",
    });
    expect(parseReviewListParams({ sao: "9", hien: "?", trang: "-1" })).toEqual({
      q: "", stars: null, visibility: null, page: 1, id: null,
    });
  });
});

describe("reviewListHref", () => {
  const base = parseReviewListParams({ q: "an", trang: "2", id: "x" });
  it("writes only non-default params", () => {
    expect(reviewListHref(parseReviewListParams({}))).toBe("/admin/reviews");
    expect(reviewListHref(base)).toBe("/admin/reviews?q=an&trang=2&id=x");
  });
  it("a filter change goes to page 1 and closes the detail", () => {
    expect(reviewListHref(base, { stars: "low" })).toBe("/admin/reviews?sao=thap&q=an");
  });
});

describe("buildReviewList", () => {
  const all = [
    r({ id: "a", rating: 1, createdAt: "2026-12-03T00:00:00Z", reviewerName: "Bình" }),
    r({ id: "b", rating: 5, createdAt: "2026-12-05T00:00:00Z", productName: "Quạt Điện" }),
    r({ id: "c", rating: 3, createdAt: "2026-12-04T00:00:00Z", isPublished: false }),
  ];
  const p = (o: Record<string, string> = {}) => parseReviewListParams(o);
  it("newest first", () => {
    expect(buildReviewList(all, p()).rows.map((x) => x.id)).toEqual(["b", "c", "a"]);
  });
  it("searches name or product without accents", () => {
    expect(buildReviewList(all, p({ q: "binh" })).rows.map((x) => x.id)).toEqual(["a"]);
    expect(buildReviewList(all, p({ q: "quat dien" })).rows.map((x) => x.id)).toEqual(["b"]);
  });
  it("filters low stars and hidden, and counts after search", () => {
    expect(buildReviewList(all, p({ sao: "thap" })).rows.map((x) => x.id)).toEqual(["a"]);
    expect(buildReviewList(all, p({ hien: "an" })).rows.map((x) => x.id)).toEqual(["c"]);
    const v = buildReviewList(all, p());
    expect(v.counts).toEqual({ all: 3, low: 1, hidden: 1 });
  });
  it("pages", () => {
    const many = Array.from({ length: PAGE_SIZE + 5 }, (_, i) => r({ id: String(i), createdAt: `2026-11-${String((i % 28) + 1).padStart(2, "0")}T00:00:00Z` }));
    const v = buildReviewList(many, p({ trang: "9" }));
    expect(v.pageCount).toBe(2);
    expect(v.page).toBe(2);
    expect(v.rows).toHaveLength(5);
  });
});
