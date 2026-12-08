import { describe, expect, it } from "vitest";

import {
  applicableDefinitions,
  attributeIssues,
  groupDefinitions,
  pruneAttributeValues,
  setAttributeValue,
  staleValueCount,
  valueToRaw,
  type AttrDef,
  type AttrValue,
} from "../productAttributes";

const def = (over: Partial<AttrDef> & { id: string }): AttrDef => ({
  categoryIds: [],
  code: over.id,
  name: over.id,
  groupLabel: null,
  dataType: "text",
  unit: null,
  options: [],
  orderIndex: 0,
  isRequired: false,
  ...over,
});

describe("applicableDefinitions", () => {
  const defs = [
    def({ id: "g", orderIndex: 5 }),
    def({ id: "a", categoryIds: ["c1"], orderIndex: 1 }),
    def({ id: "b", categoryIds: ["c2"] }),
  ];
  it("lấy thuộc tính gắn danh mục và thuộc tính chung, theo orderIndex rồi tên", () => {
    expect(applicableDefinitions(defs, "c1").map((d) => d.id)).toEqual(["a", "g"]);
    expect(applicableDefinitions(defs, "c2").map((d) => d.id)).toEqual(["b", "g"]);
  });
  it("chưa chọn danh mục: chỉ thuộc tính chung", () => {
    expect(applicableDefinitions(defs, "").map((d) => d.id)).toEqual(["g"]);
  });
});

describe("groupDefinitions", () => {
  it("nhóm theo groupLabel giữ thứ tự xuất hiện, không nhãn thì 'Chung' đứng đầu", () => {
    const g = groupDefinitions([
      def({ id: "1", groupLabel: "Dàn nóng" }),
      def({ id: "2" }),
      def({ id: "3", groupLabel: "Dàn lạnh" }),
      def({ id: "4", groupLabel: "Dàn nóng" }),
    ]);
    expect(g.map((x) => [x.label, x.items.map((d) => d.id)])).toEqual([
      ["Chung", ["2"]],
      ["Dàn nóng", ["1", "4"]],
      ["Dàn lạnh", ["3"]],
    ]);
  });
});

describe("setAttributeValue / valueToRaw", () => {
  const num = def({ id: "n", dataType: "number" });
  it("number: chuỗi thành số, rỗng thì xoá giá trị", () => {
    let v = setAttributeValue([], num, "24000");
    expect(v).toEqual([{ attributeDefinitionId: "n", valueNumber: 24000 }]);
    expect(valueToRaw(num, v)).toBe("24000");
    v = setAttributeValue(v, num, "");
    expect(v).toEqual([]);
  });
  it("number: không phải số thì xoá (không lưu NaN)", () => {
    expect(setAttributeValue([{ attributeDefinitionId: "n", valueNumber: 1 }], num, "abc")).toEqual([]);
  });
  it("text và select dùng valueText, chuỗi chỉ có khoảng trắng coi là rỗng", () => {
    const t = def({ id: "t" });
    expect(setAttributeValue([], t, "Daikin")).toEqual([{ attributeDefinitionId: "t", valueText: "Daikin" }]);
    expect(setAttributeValue([{ attributeDefinitionId: "t", valueText: "x" }], t, "  ")).toEqual([]);
  });
  it("boolean: 'true'/'false'/'' ", () => {
    const b = def({ id: "b", dataType: "boolean" });
    expect(setAttributeValue([], b, "false")).toEqual([{ attributeDefinitionId: "b", valueBoolean: false }]);
    expect(valueToRaw(b, [{ attributeDefinitionId: "b", valueBoolean: false }])).toBe("false");
    expect(valueToRaw(b, [])).toBe("");
  });
  it("multiselect: danh sách, rỗng thì xoá", () => {
    const m = def({ id: "m", dataType: "multiselect", options: ["a", "b"] });
    expect(setAttributeValue([], m, ["a", "b"])).toEqual([{ attributeDefinitionId: "m", valueOptions: ["a", "b"] }]);
    expect(setAttributeValue([{ attributeDefinitionId: "m", valueOptions: ["a"] }], m, [])).toEqual([]);
  });
  it("ghi đè giá trị cũ, không đụng giá trị khác", () => {
    const t = def({ id: "t" });
    const before: AttrValue[] = [
      { attributeDefinitionId: "x", valueText: "keep" },
      { attributeDefinitionId: "t", valueText: "old" },
    ];
    expect(setAttributeValue(before, t, "new")).toEqual([
      { attributeDefinitionId: "x", valueText: "keep" },
      { attributeDefinitionId: "t", valueText: "new" },
    ]);
  });
});

describe("attributeIssues", () => {
  const defs = [def({ id: "hp", name: "Phân khúc HP", dataType: "select", isRequired: true, categoryIds: ["c1"] }), def({ id: "o" })];
  it("thuộc tính bắt buộc còn thiếu báo theo id", () => {
    expect(attributeIssues(defs, "c1", [])).toEqual({ hp: "Phân khúc HP là thông số bắt buộc của danh mục này" });
  });
  it("đủ thì không lỗi; thuộc tính bắt buộc của danh mục khác không tính", () => {
    expect(attributeIssues(defs, "c1", [{ attributeDefinitionId: "hp", valueText: "2 HP" }])).toEqual({});
    expect(attributeIssues(defs, "c2", [])).toEqual({});
  });
  it("select có giá trị không còn trong options thì báo", () => {
    const d = def({ id: "s", name: "Loại", dataType: "select", options: ["A", "B"] });
    expect(attributeIssues([d], "", [{ attributeDefinitionId: "s", valueText: "Z" }])).toEqual({
      s: 'Loại: "Z" không còn trong danh sách chọn',
    });
  });
});

describe("pruneAttributeValues / staleValueCount", () => {
  const defs = [def({ id: "a", categoryIds: ["c1"] }), def({ id: "g" })];
  const values: AttrValue[] = [
    { attributeDefinitionId: "a", valueText: "1" },
    { attributeDefinitionId: "g", valueText: "2" },
    { attributeDefinitionId: "gone", valueText: "3" },
  ];
  it("bỏ giá trị của thuộc tính không áp dụng cho danh mục (Go sẽ trả 400 nếu gửi)", () => {
    expect(pruneAttributeValues(defs, "c1", values).map((v) => v.attributeDefinitionId)).toEqual(["a", "g"]);
    expect(pruneAttributeValues(defs, "c2", values).map((v) => v.attributeDefinitionId)).toEqual(["g"]);
  });
  it("đếm số giá trị sẽ bị bỏ", () => {
    expect(staleValueCount(defs, "c1", values)).toBe(1);
    expect(staleValueCount(defs, "c2", values)).toBe(2);
  });
});
