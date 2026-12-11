import { describe, expect, it } from "vitest";

import type { Brand } from "../../domain/types";
import { brandListHref, buildBrandList, PAGE_SIZE, parseBrandListParams } from "../brandList";

const brand = (name: string, over: Partial<Brand> = {}): Brand => ({
  id: name,
  name,
  slug: name.toLowerCase(),
  logoUrl: "",
  isFeatured: false,
  orderIndex: 0,
  createdAt: "",
  updatedAt: "",
  deletedAt: null,
  ...over,
});

describe("danh sách thương hiệu (#191)", () => {
  it("đọc URL, bỏ giá trị lạ", () => {
    expect(parseBrandListParams({ loc: "noi-bat", q: " dai ", trang: "2" })).toEqual({
      featured: true,
      q: "dai",
      page: 2,
    });
    expect(parseBrandListParams({ loc: "x", trang: "-1" })).toEqual({
      featured: false,
      q: "",
      page: 1,
    });
  });

  it("đổi bộ lọc thì về trang 1; chỉ ghi tham số khác mặc định", () => {
    const p = parseBrandListParams({ trang: "3" });
    expect(brandListHref(p)).toBe("/admin/brands?trang=3");
    expect(brandListHref(p, { featured: true })).toBe("/admin/brands?loc=noi-bat");
    expect(brandListHref(p, { page: 1 })).toBe("/admin/brands");
  });

  it("sắp theo thứ tự rồi tên; tìm bỏ dấu; đếm sau khi tìm", () => {
    const all = [
      brand("Panasonic", { orderIndex: 1 }),
      brand("LG"),
      brand("Daikin", { isFeatured: true }),
    ];
    const view = buildBrandList(all, parseBrandListParams({}));
    expect(view.rows.map((b) => b.name)).toEqual(["Daikin", "LG", "Panasonic"]);
    expect(view.counts).toEqual({ all: 3, featured: 1 });

    const found = buildBrandList(all, parseBrandListParams({ q: "dáik", loc: "noi-bat" }));
    expect(found.rows.map((b) => b.name)).toEqual(["Daikin"]);
    expect(found.counts).toEqual({ all: 1, featured: 1 });
  });

  it("chia trang, trang quá lớn thì về trang cuối", () => {
    const all = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => brand(`B${i}`, { orderIndex: i }));
    const view = buildBrandList(all, parseBrandListParams({ trang: "9" }));
    expect(view).toMatchObject({ page: 2, pageCount: 2, total: PAGE_SIZE + 1 });
    expect(view.rows).toHaveLength(1);
  });
});
