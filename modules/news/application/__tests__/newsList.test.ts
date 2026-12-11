import { describe, expect, it } from "vitest";

import type { News } from "../../domain/types";
import { buildNewsList, newsListHref, PAGE_SIZE, parseNewsListParams } from "../newsList";

const news = (title: string, over: Partial<News> = {}): News => ({
  id: title,
  title,
  titleAlign: "center",
  slug: title.toLowerCase().replace(/\s+/g, "-"),
  images: [],
  content: {},
  isPublished: true,
  orderIndex: 0,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "",
  deletedAt: null,
  ...over,
});

const base = { status: null, q: "", page: 1 } as const;

describe("danh sách tin tức (#212)", () => {
  it("đọc URL, bỏ giá trị lạ", () => {
    expect(parseNewsListParams({ tt: "an", q: " máy lạnh ", trang: "2" })).toEqual({
      status: "hidden",
      q: "máy lạnh",
      page: 2,
    });
    expect(parseNewsListParams({ tt: "hien" }).status).toBe("shown");
    expect(parseNewsListParams({ tt: "x", trang: "-1" })).toEqual(base);
  });

  it("link giữ bộ lọc; đổi lọc thì về trang 1", () => {
    expect(newsListHref({ ...base, page: 3 })).toBe("/admin/news?trang=3");
    expect(newsListHref({ ...base, page: 3 }, { status: "hidden" })).toBe("/admin/news?tt=an");
    expect(newsListHref({ ...base, status: "shown" }, { q: "điện" })).toBe(
      "/admin/news?tt=hien&q=%C4%91i%E1%BB%87n",
    );
    expect(newsListHref(base)).toBe("/admin/news");
  });

  it("tìm bỏ dấu theo tiêu đề và slug; xếp theo thứ tự rồi bài mới; đếm theo trạng thái", () => {
    const all = [
      news("Mẹo tiết kiệm điện", { orderIndex: 2 }),
      news("Cũ", { orderIndex: 1, createdAt: "2025-01-01T00:00:00Z" }),
      news("Mới", { orderIndex: 1, isPublished: false, createdAt: "2026-06-01T00:00:00Z" }),
    ];
    const v = buildNewsList(all, base);
    expect(v.rows.map((r) => r.title)).toEqual(["Mới", "Cũ", "Mẹo tiết kiệm điện"]);
    expect(v.counts).toEqual({ all: 3, shown: 2, hidden: 1 });
    expect(buildNewsList(all, { ...base, q: "tiet kiem" }).rows.map((r) => r.title)).toEqual([
      "Mẹo tiết kiệm điện",
    ]);
    expect(buildNewsList(all, { ...base, status: "hidden" }).rows.map((r) => r.title)).toEqual(["Mới"]);
  });

  it("chia trang", () => {
    const all = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => news(`T${String(i).padStart(2, "0")}`));
    const v = buildNewsList(all, { ...base, page: 9 });
    expect(v.pageCount).toBe(2);
    expect(v.rows).toHaveLength(1);
  });
});
