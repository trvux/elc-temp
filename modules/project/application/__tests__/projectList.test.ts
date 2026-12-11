import { describe, expect, it } from "vitest";

import { EMPTY_FACTS, type ProjectWithCategory } from "../../domain/types";
import {
  buildProjectList,
  PAGE_SIZE,
  parseProjectListParams,
  projectListHref,
} from "../projectList";

const project = (title: string, over: Partial<ProjectWithCategory> = {}): ProjectWithCategory => ({
  id: title,
  title,
  titleAlign: "center",
  slug: title.toLowerCase().replace(/\s+/g, "-"),
  description: null,
  images: [],
  isFeatured: false,
  isPublished: true,
  orderIndex: 0,
  projectTypeId: null,
  facts: EMPTY_FACTS,
  createdAt: "",
  updatedAt: "",
  deletedAt: null,
  ...over,
});

const cat = (id: string, groupId: string, condition: "new" | "used" = "new") => ({
  id,
  name: id,
  slug: id,
  groupId,
  condition,
});

describe("danh sách dự án (#205)", () => {
  it("đọc URL, bỏ giá trị lạ", () => {
    expect(
      parseProjectListParams({ tt: "an", q: " vrf ", loai: "t1", nhom: "g1", trang: "2", nb: "1" }),
    ).toMatchObject({ status: "hidden", q: "vrf", type: "t1", group: "g1", page: 2, featured: true });
    expect(parseProjectListParams({ tt: "x", trang: "-1", nb: "0" })).toMatchObject({
      status: null,
      page: 1,
      featured: false,
    });
  });

  it("đổi bộ lọc thì về trang 1; chỉ ghi tham số khác mặc định", () => {
    const p = parseProjectListParams({ trang: "3" });
    expect(projectListHref(p)).toBe("/admin/projects?trang=3");
    expect(projectListHref(p, { status: "shown" })).toBe("/admin/projects?tt=hien");
    expect(projectListHref(p, { page: 1 })).toBe("/admin/projects");
  });

  it("đổi nhóm danh mục thì bỏ danh mục; đổi mảng thì bỏ dịch vụ", () => {
    const p = parseProjectListParams({ nhom: "g1", dm: "c1", mang: "l1", dv: "s1" });
    expect(projectListHref(p, { group: "g2" })).toBe("/admin/projects?nhom=g2&mang=l1&dv=s1");
    expect(projectListHref(p, { line: "l2" })).toBe("/admin/projects?nhom=g1&dm=c1&mang=l2");
  });

  it("lọc theo trạng thái, nổi bật, loại hình, nhóm, danh mục, dịch vụ, tình trạng", () => {
    const all = [
      project("A", { isPublished: false, projectTypeId: "t1" }),
      project("B", { isFeatured: true, categories: [cat("c1", "g1", "used")] }),
      project("C", { services: [{ id: "s1", title: "S", slug: "s", line: "install" as never }] }),
    ];
    const run = (raw: Record<string, string>) =>
      buildProjectList(all, parseProjectListParams(raw)).rows.map((r) => r.title);
    expect(run({ tt: "an" })).toEqual(["A"]);
    expect(run({ tt: "hien" }).sort()).toEqual(["B", "C"]);
    expect(run({ nb: "1" })).toEqual(["B"]);
    expect(run({ loai: "t1" })).toEqual(["A"]);
    expect(run({ nhom: "g1" })).toEqual(["B"]);
    expect(run({ dm: "c1" })).toEqual(["B"]);
    expect(run({ dv: "s1" })).toEqual(["C"]);
    expect(run({ tinhtrang: "used" })).toEqual(["B"]);
  });

  it("sắp theo thứ tự rồi tên; tìm bỏ dấu; đếm trạng thái sau khi tìm", () => {
    const all = [
      project("Máy lạnh B", { orderIndex: 1 }),
      project("Máy lạnh A", { orderIndex: 1, isPublished: false }),
      project("Quạt", { orderIndex: 0 }),
    ];
    const v = buildProjectList(all, parseProjectListParams({ q: "may lanh" }));
    expect(v.rows.map((r) => r.title)).toEqual(["Máy lạnh A", "Máy lạnh B"]);
    expect(v.counts).toEqual({ all: 2, shown: 1, hidden: 1 });
  });

  it("chia trang và kẹp số trang", () => {
    const all = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => project(`P${String(i).padStart(2, "0")}`));
    const v = buildProjectList(all, parseProjectListParams({ trang: "9" }));
    expect(v.pageCount).toBe(2);
    expect(v.page).toBe(2);
    expect(v.rows).toHaveLength(1);
  });
});
