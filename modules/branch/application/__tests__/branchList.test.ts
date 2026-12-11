import { describe, expect, it } from "vitest";

import type { Branch } from "../../domain/types";
import { buildBranchList, branchListHref, PAGE_SIZE, parseBranchListParams } from "../branchList";

const pg = (name: string, over: Partial<Branch> = {}): Branch => ({
  id: name,
  name,
  nameAlign: "center",
  address: "1 Lê Lợi",
  phone: "",
  email: "",
  mapsUrl: "",
  mapsEmbed: "",
  description: {},
  images: [],
  slug: name.toLowerCase().replace(/\s+/g, "-"),
  content: {},
  isPublished: true,
  orderIndex: 0,
  createdAt: "2026-01-01T00:00:00Z",
  updatedAt: "",
  deletedAt: null,
  ...over,
});

const base = { status: null, q: "", page: 1 } as const;

describe("danh sách chi nhánh (#216)", () => {
  it("đọc URL, bỏ giá trị lạ", () => {
    expect(parseBranchListParams({ tt: "an", q: " bảo hành ", trang: "2" })).toEqual({
      status: "hidden",
      q: "bảo hành",
      page: 2,
    });
    expect(parseBranchListParams({ tt: "hien" }).status).toBe("shown");
    expect(parseBranchListParams({ tt: "x", trang: "-1" })).toEqual(base);
  });

  it("link giữ bộ lọc; đổi lọc thì về trang 1", () => {
    expect(branchListHref({ ...base, page: 3 })).toBe("/admin/branches?trang=3");
    expect(branchListHref({ ...base, page: 3 }, { status: "hidden" })).toBe("/admin/branches?tt=an");
    expect(branchListHref({ ...base, status: "shown" }, { q: "điện" })).toBe(
      "/admin/branches?tt=hien&q=%C4%91i%E1%BB%87n",
    );
    expect(branchListHref(base)).toBe("/admin/branches");
  });

  it("tìm bỏ dấu theo tiêu đề và slug; xếp theo thứ tự rồi bài mới; đếm theo trạng thái", () => {
    const all = [
      pg("Về chúng tôi", { orderIndex: 2 }),
      pg("Cũ", { orderIndex: 1, createdAt: "2025-01-01T00:00:00Z" }),
      pg("Mới", { orderIndex: 1, isPublished: false, createdAt: "2026-06-01T00:00:00Z" }),
    ];
    const v = buildBranchList(all, base);
    expect(v.rows.map((r) => r.name)).toEqual(["Mới", "Cũ", "Về chúng tôi"]);
    expect(v.counts).toEqual({ all: 3, shown: 2, hidden: 1 });
    expect(buildBranchList(all, { ...base, q: "chung toi" }).rows.map((r) => r.name)).toEqual([
      "Về chúng tôi",
    ]);
    expect(buildBranchList(all, { ...base, status: "hidden" }).rows.map((r) => r.name)).toEqual(["Mới"]);
  });

  it("chia trang", () => {
    const all = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => pg(`T${String(i).padStart(2, "0")}`));
    const v = buildBranchList(all, { ...base, page: 9 });
    expect(v.pageCount).toBe(2);
    expect(v.rows).toHaveLength(1);
  });
});
