import { describe, expect, it } from "vitest";

import type { Group } from "../../domain/types";
import { buildGroupList, groupListHref, parseGroupListParams } from "../groupList";

const group = (name: string, over: Partial<Group> = {}): Group => ({
  id: name,
  name,
  slug: name.toLowerCase(),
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

describe("danh sách nhóm danh mục (#195)", () => {
  it("đọc và ghi URL; đổi bộ lọc thì về trang 1", () => {
    const p = parseGroupListParams({ loc: "an", q: " may ", trang: "3" });
    expect(p).toEqual({ show: "hidden", q: "may", page: 3 });
    expect(groupListHref(p)).toBe("/admin/group-categories?loc=an&q=may&trang=3");
    expect(groupListHref(p, { show: "all", q: "" })).toBe("/admin/group-categories");
    expect(parseGroupListParams({ loc: "x" }).show).toBe("all");
  });

  it("xếp theo thứ tự rồi tên", () => {
    const all = [group("C", { orderIndex: 2 }), group("B", { orderIndex: 1 }), group("A", { orderIndex: 2 })];
    expect(buildGroupList(all, parseGroupListParams({})).rows.map((g) => g.name)).toEqual(["B", "A", "C"]);
  });

  it("lọc đang ẩn, từ khoá bỏ dấu; số đếm theo từ khoá", () => {
    const all = [
      group("Máy lạnh", { isHidden: true }),
      group("Máy giặt", { isFeatured: true }),
      group("Quạt"),
    ];
    const view = buildGroupList(all, parseGroupListParams({ loc: "an", q: "may" }));
    expect(view.rows.map((g) => g.name)).toEqual(["Máy lạnh"]);
    expect(view.counts).toEqual({ all: 2, featured: 1, hidden: 1 });
  });
});
