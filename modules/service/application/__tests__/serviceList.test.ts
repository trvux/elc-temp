import { describe, expect, it } from "vitest";

import type { Service } from "../../domain/types";
import {
  buildServiceList,
  PAGE_SIZE,
  parseServiceListParams,
  serviceListHref,
} from "../serviceList";

const service = (title: string, over: Partial<Service> = {}): Service => ({
  id: title,
  title,
  titleAlign: "left",
  slug: title.toLowerCase().replace(/\s+/g, "-"),
  labels: null,
  line: "dich-vu",
  briefPrompts: [],
  briefFields: [],
  categoryIds: [],
  description: null,
  content: null,
  images: [],
  metaTitle: null,
  metaDescription: null,
  isPublished: true,
  orderIndex: 0,
  createdAt: "",
  updatedAt: "",
  deletedAt: null,
  ...over,
});

describe("danh sách dịch vụ (#207)", () => {
  it("đọc URL, bỏ giá trị lạ", () => {
    expect(parseServiceListParams({ tt: "an", mang: "thi-cong", q: " vrf ", trang: "2" })).toEqual({
      status: "hidden",
      line: "thi-cong",
      q: "vrf",
      page: 2,
    });
    expect(parseServiceListParams({ tt: "x", mang: "y", trang: "-1" })).toEqual({
      status: null,
      line: null,
      q: "",
      page: 1,
    });
  });

  it("đổi bộ lọc thì về trang 1; chỉ ghi tham số khác mặc định", () => {
    const p = parseServiceListParams({ trang: "3" });
    expect(serviceListHref(p)).toBe("/admin/services?trang=3");
    expect(serviceListHref(p, { line: "thi-cong" })).toBe("/admin/services?mang=thi-cong");
    expect(serviceListHref(p, { status: "shown" })).toBe("/admin/services?tt=hien");
    expect(serviceListHref(p, { page: 1 })).toBe("/admin/services");
  });

  it("sắp theo thứ tự rồi tên; tìm bỏ dấu; đếm sau khi tìm và lọc mảng, chưa tính trạng thái", () => {
    const all = [
      service("Vệ sinh máy lạnh", { orderIndex: 2 }),
      service("Sửa chữa", { orderIndex: 1, isPublished: false }),
      service("Thi công VRV", { orderIndex: 0, line: "thi-cong" }),
    ];
    const view = buildServiceList(all, parseServiceListParams({}));
    expect(view.rows.map((s) => s.title)).toEqual(["Thi công VRV", "Sửa chữa", "Vệ sinh máy lạnh"]);
    expect(view.counts).toEqual({ all: 3, shown: 2, hidden: 1 });

    const found = buildServiceList(all, parseServiceListParams({ q: "ve sinh" }));
    expect(found.rows.map((s) => s.title)).toEqual(["Vệ sinh máy lạnh"]);

    const hidden = buildServiceList(all, parseServiceListParams({ tt: "an" }));
    expect(hidden.rows.map((s) => s.title)).toEqual(["Sửa chữa"]);
    expect(hidden.counts.all).toBe(3);

    const line = buildServiceList(all, parseServiceListParams({ mang: "thi-cong" }));
    expect(line.rows.map((s) => s.title)).toEqual(["Thi công VRV"]);
    expect(line.counts).toEqual({ all: 1, shown: 1, hidden: 0 });
  });

  it("chia trang, trang vượt quá thì về trang cuối", () => {
    const all = Array.from({ length: PAGE_SIZE + 3 }, (_, i) =>
      service(`DV ${String(i).padStart(2, "0")}`),
    );
    const p2 = buildServiceList(all, parseServiceListParams({ trang: "2" }));
    expect(p2.rows).toHaveLength(3);
    expect(p2.pageCount).toBe(2);
    expect(buildServiceList(all, parseServiceListParams({ trang: "9" })).page).toBe(2);
  });
});
