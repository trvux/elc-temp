import { describe, expect, it } from "vitest";

import type { Page } from "../../domain/types";
import { buildPageList, pageListHref, PAGE_SIZE, parsePageListParams } from "../pageList";

const pg = (title: string, over: Partial<Page> = {}): Page => ({
  id: title,
  title,
  titleAlign: "center",
  slug: title.toLowerCase().replace(/\s+/g, "-"),
  content: {},
  isPublished: true,
  orderIndex: 0,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "",
  deletedAt: null,
  ...over,
});

const base = { status: null, q: "", page: 1 } as const;

describe("danh sách trang tĩnh (#214)", () => {
  it("đọc URL, bỏ giá trị lạ", () => {
    expect(parsePageListParams({ tt: "an", q: " bảo hành ", trang: "2" })).toEqual({
      status: "hidden",
      q: "bảo hành",
      page: 2,
    });
    expect(parsePageListParams({ tt: "hien" }).status).toBe("shown");
    expect(parsePageListParams({ tt: "x", trang: "-1" })).toEqual(base);
  });

  it("link giữ bộ lọc; đổi lọc thì về trang 1", () => {
    expect(pageListHref({ ...base, page: 3 })).toBe("/admin/pages?trang=3");
    expect(pageListHref({ ...base, page: 3 }, { status: "hidden" })).toBe("/admin/pages?tt=an");
    expect(pageListHref({ ...base, status: "shown" }, { q: "điện" })).toBe(
      "/admin/pages?tt=hien&q=%C4%91i%E1%BB%87n",
    );
    expect(pageListHref(base)).toBe("/admin/pages");
  });

  it("tìm bỏ dấu theo tiêu đề và slug; xếp theo thứ tự rồi bài mới; đếm theo trạng thái", () => {
    const all = [
      pg("Về chúng tôi", { orderIndex: 2 }),
      pg("Cũ", { orderIndex: 1, createdAt: "2025-01-01T00:00:00Z" }),
      pg("Mới", { orderIndex: 1, isPublished: false, createdAt: "2026-06-01T00:00:00Z" }),
    ];
    const v = buildPageList(all, base);
    expect(v.rows.map((r) => r.title)).toEqual(["Mới", "Cũ", "Về chúng tôi"]);
    expect(v.counts).toEqual({ all: 3, shown: 2, hidden: 1 });
    expect(buildPageList(all, { ...base, q: "chung toi" }).rows.map((r) => r.title)).toEqual([
      "Về chúng tôi",
    ]);
    expect(buildPageList(all, { ...base, status: "hidden" }).rows.map((r) => r.title)).toEqual(["Mới"]);
  });

  it("chia trang", () => {
    const all = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => pg(`T${String(i).padStart(2, "0")}`));
    const v = buildPageList(all, { ...base, page: 9 });
    expect(v.pageCount).toBe(2);
    expect(v.rows).toHaveLength(1);
  });
});
