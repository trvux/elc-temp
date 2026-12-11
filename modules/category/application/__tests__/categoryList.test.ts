import { describe, expect, it } from "vitest";

import type { CategoryWithGroup } from "../../domain/types";
import { buildCategoryList, categoryListHref, parseCategoryListParams } from "../categoryList";

const group = (id: string, orderIndex = 0) =>
  ({ id, name: id, orderIndex }) as CategoryWithGroup["group"];

const cat = (name: string, over: Partial<CategoryWithGroup> = {}): CategoryWithGroup => ({
  id: name,
  name,
  slug: name.toLowerCase(),
  groupId: over.group?.id ?? null,
  imageUrl: null,
  metaTitle: null,
  metaDescription: null,
  isFeatured: false,
  isHidden: false,
  orderIndex: 0,
  createdAt: "",
  updatedAt: "",
  deletedAt: null,
  ...over,
});

describe("danh sách danh mục (#193)", () => {
  it("đọc và ghi URL; đổi bộ lọc thì về trang 1", () => {
    const p = parseCategoryListParams({ loc: "an", nhom: "g1", q: " may ", trang: "3" });
    expect(p).toEqual({ show: "hidden", group: "g1", q: "may", page: 3 });
    expect(categoryListHref(p)).toBe("/admin/categories?loc=an&nhom=g1&q=may&trang=3");
    expect(categoryListHref(p, { show: "all", group: "", q: "" })).toBe("/admin/categories");
    expect(parseCategoryListParams({ loc: "x" }).show).toBe("all");
  });

  it("xếp theo nhóm, rồi thứ tự; chưa có nhóm đứng cuối", () => {
    const all = [
      cat("Lẻ"),
      cat("B", { group: group("Quạt", 2) }),
      cat("C", { group: group("Máy lạnh", 1), orderIndex: 2 }),
      cat("D", { group: group("Máy lạnh", 1), orderIndex: 1 }),
    ];
    const view = buildCategoryList(all, parseCategoryListParams({}));
    expect(view.rows.map((c) => c.name)).toEqual(["D", "C", "B", "Lẻ"]);
  });

  it("lọc theo nhóm, đang ẩn, từ khoá bỏ dấu; số đếm theo nhóm và từ khoá", () => {
    const all = [
      cat("Máy lạnh treo", { group: group("g1"), isHidden: true }),
      cat("Máy lạnh âm trần", { group: group("g1"), isFeatured: true }),
      cat("Quạt"),
    ];
    const view = buildCategoryList(all, parseCategoryListParams({ nhom: "g1", loc: "an", q: "may" }));
    expect(view.rows.map((c) => c.name)).toEqual(["Máy lạnh treo"]);
    expect(view.counts).toEqual({ all: 2, featured: 1, hidden: 1 });
    expect(buildCategoryList(all, parseCategoryListParams({ nhom: "none" })).total).toBe(1);
  });
});
