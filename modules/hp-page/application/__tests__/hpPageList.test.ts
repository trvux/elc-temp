import { describe, expect, it } from "vitest";

import type { HpPage } from "../../domain";
import { buildHpPageList, hpPageListHref, PAGE_SIZE, parseHpPageListParams } from "../hpPageList";

const hp = (name: string, over: Partial<HpPage> = {}): HpPage => ({
  id: name,
  name,
  slug: name.toLowerCase().replace(/ /g, "-"),
  imageUrl: "",
  orderIndex: 0,
  attributeCode: null,
  attributeValues: [],
  categoryIds: [],
  brandIds: [],
  createdAt: "",
  updatedAt: "",
  deletedAt: null,
  ...over,
});

describe("danh sách trang công suất (#201)", () => {
  it("đọc URL, bỏ giá trị lạ", () => {
    expect(parseHpPageListParams({ q: " 1hp ", trang: "2" })).toEqual({ q: "1hp", page: 2 });
    expect(parseHpPageListParams({ trang: "-1" })).toEqual({ q: "", page: 1 });
  });

  it("đổi từ khoá thì về trang 1; chỉ ghi tham số khác mặc định", () => {
    const p = parseHpPageListParams({ trang: "3" });
    expect(hpPageListHref(p)).toBe("/admin/hp-pages?trang=3");
    expect(hpPageListHref(p, { q: "may" })).toBe("/admin/hp-pages?q=may");
    expect(hpPageListHref(p, { page: 1 })).toBe("/admin/hp-pages");
  });

  it("sắp theo thứ tự rồi tên; tìm bỏ dấu theo tên và đường dẫn", () => {
    const all = [
      hp("Máy lạnh 2HP", { orderIndex: 2 }),
      hp("Máy lạnh 1HP", { orderIndex: 1 }),
      hp("Máy lạnh Daikin", { orderIndex: 1 }),
    ];
    const v = buildHpPageList(all, { q: "", page: 1 });
    expect(v.rows.map((r) => r.name)).toEqual(["Máy lạnh 1HP", "Máy lạnh Daikin", "Máy lạnh 2HP"]);
    expect(buildHpPageList(all, { q: "may lanh 2hp", page: 1 }).rows).toHaveLength(1);
    expect(buildHpPageList(all, { q: "may-lanh-daikin", page: 1 }).total).toBe(1);
  });

  it("chia trang và kẹp số trang vượt quá", () => {
    const all = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => hp(`T${String(i).padStart(2, "0")}`));
    const v = buildHpPageList(all, { q: "", page: 99 });
    expect(v.pageCount).toBe(2);
    expect(v.page).toBe(2);
    expect(v.rows).toHaveLength(1);
  });
});
