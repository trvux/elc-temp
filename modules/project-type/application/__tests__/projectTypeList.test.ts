import { describe, expect, it } from "vitest";

import type { ProjectTypeWithCategories } from "../../domain/types";
import {
  buildProjectTypeList,
  PAGE_SIZE,
  parseProjectTypeListParams,
  projectTypeListHref,
} from "../projectTypeList";

const type = (name: string, over: Partial<ProjectTypeWithCategories> = {}): ProjectTypeWithCategories => ({
  id: name,
  name,
  slug: name.toLowerCase().replace(/\s+/g, "-"),
  image: null,
  metaTitle: null,
  metaDescription: null,
  isFeatured: false,
  orderIndex: 0,
  createdAt: "",
  updatedAt: "",
  deletedAt: null,
  categories: [],
  ...over,
});

const base = { featured: null, q: "", page: 1 };

describe("danh sách loại công trình (#210)", () => {
  it("đọc URL, bỏ giá trị lạ", () => {
    expect(parseProjectTypeListParams({ nb: "co", q: " biệt ", trang: "2" })).toEqual({
      featured: "yes",
      q: "biệt",
      page: 2,
    });
    expect(parseProjectTypeListParams({ nb: "x", trang: "-1" })).toEqual(base);
  });

  it("link giữ bộ lọc; đổi lọc thì về trang 1", () => {
    expect(projectTypeListHref({ ...base, page: 3 })).toBe("/admin/project-types?trang=3");
    expect(projectTypeListHref({ ...base, page: 3 }, { q: "villa" })).toBe(
      "/admin/project-types?q=villa",
    );
    expect(projectTypeListHref(base)).toBe("/admin/project-types");
  });

  it("tìm bỏ dấu theo tên và slug; xếp theo thứ tự rồi tên; đếm nổi bật", () => {
    const all = [
      type("Villa", { orderIndex: 2, isFeatured: true }),
      type("Biệt thự", { orderIndex: 1 }),
      type("Nhà xưởng", { orderIndex: 1 }),
    ];
    const v = buildProjectTypeList(all, base);
    expect(v.rows.map((r) => r.name)).toEqual(["Biệt thự", "Nhà xưởng", "Villa"]);
    expect(v.counts).toEqual({ all: 3, featured: 1 });
    expect(buildProjectTypeList(all, { ...base, q: "biet thu" }).rows.map((r) => r.name)).toEqual([
      "Biệt thự",
    ]);
    expect(buildProjectTypeList(all, { ...base, featured: "yes" }).total).toBe(1);
  });

  it("chia trang", () => {
    const all = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => type(`T${String(i).padStart(2, "0")}`));
    const v = buildProjectTypeList(all, { ...base, page: 9 });
    expect(v.pageCount).toBe(2);
    expect(v.rows).toHaveLength(1);
  });
});
