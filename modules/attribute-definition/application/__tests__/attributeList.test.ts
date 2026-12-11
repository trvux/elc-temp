import { describe, expect, it } from "vitest";

import type { AttributeDefinition } from "../../domain/types";
import {
  attributeListHref,
  buildAttributeList,
  GLOBAL_CATEGORY,
  PAGE_SIZE,
  parseAttributeListParams,
  parseOptions,
} from "../attributeList";

const def = (over: Partial<AttributeDefinition>): AttributeDefinition => ({
  id: over.code ?? "id",
  categoryIds: [],
  code: "code",
  name: "Tên",
  groupLabel: null,
  dataType: "text",
  unit: null,
  options: [],
  orderIndex: 0,
  isRequired: false,
  createdAt: "",
  updatedAt: "",
  deletedAt: null,
  ...over,
});

const all = [
  def({ code: "do_on", name: "Độ ồn", groupLabel: "Dàn lạnh", orderIndex: 2, categoryIds: ["a"] }),
  def({ code: "btu", name: "Công suất", groupLabel: "Dàn lạnh", orderIndex: 1, categoryIds: ["a", "b"] }),
  def({ code: "bao_hanh", name: "Bảo hành" }),
];
const codes = (raw: Record<string, string>) =>
  buildAttributeList(all, parseAttributeListParams(raw)).rows.map((d) => d.code);

describe("danh sách thuộc tính (#199)", () => {
  it("xếp theo nhóm hiển thị rồi thứ tự; không nhóm đứng đầu", () => {
    expect(codes({})).toEqual(["bao_hanh", "btu", "do_on"]);
  });

  it("lọc theo danh mục, và riêng thuộc tính chung", () => {
    expect(codes({ dm: "b" })).toEqual(["btu"]);
    expect(codes({ dm: GLOBAL_CATEGORY })).toEqual(["bao_hanh"]);
  });

  it("tìm theo tên, mã, nhóm; bỏ dấu", () => {
    expect(codes({ q: "do on" })).toEqual(["do_on"]);
    expect(codes({ q: "btu" })).toEqual(["btu"]);
    expect(codes({ q: "dan lanh" })).toEqual(["btu", "do_on"]);
  });

  it("chia trang, trang quá lớn về trang cuối", () => {
    const many = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => def({ code: `c${i}`, orderIndex: i }));
    const view = buildAttributeList(many, parseAttributeListParams({ trang: "9" }));
    expect([view.page, view.pageCount, view.rows.length]).toEqual([2, 2, 1]);
  });

  it("đổi bộ lọc thì về trang 1 và đóng chi tiết", () => {
    const params = parseAttributeListParams({ trang: "2", id: "x", q: "a" });
    expect(attributeListHref(params, { categoryId: "b" })).toBe(
      "/admin/attribute-definitions?dm=b&q=a",
    );
    expect(attributeListHref(params)).toBe("/admin/attribute-definitions?q=a&trang=2&id=x");
  });

  it("mỗi dòng một giá trị, giữ dấu phẩy thập phân", () => {
    expect(parseOptions(" 1,5 HP \n\nR32\nR32")).toEqual(["1,5 HP", "R32"]);
  });
});
