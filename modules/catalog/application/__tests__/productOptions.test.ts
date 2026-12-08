import { describe, expect, it } from "vitest";

import {
  comboIssues,
  missingCombos,
  optionIssues,
  renameOptionInSelections,
  renameValueInSelections,
  stripOptionFromSelections,
  variantsUsingValue,
} from "../productOptions";

const volt = { name: "Điện áp", values: ["1 pha", "3 pha"] };
const color = { name: "Màu", values: ["Trắng", "Đen"] };
const sel = (optionName: string, value: string) => ({ optionName, value });
const v = (...s: { optionName: string; value: string }[]) => ({ optionSelections: s });

describe("optionIssues", () => {
  it("hợp lệ: không có lỗi", () => {
    expect(optionIssues([volt, color])).toEqual([]);
  });
  it("tên trống, tên trùng (không phân biệt hoa thường)", () => {
    expect(optionIssues([{ name: " ", values: ["a"] }])).toEqual([
      { option: 0, message: "Tên tuỳ chọn không được để trống" },
    ]);
    expect(optionIssues([volt, { name: "điện áp", values: ["x"] }])).toEqual([
      { option: 1, message: "Tên tuỳ chọn trùng với tuỳ chọn 1" },
    ]);
  });
  it("không có giá trị, giá trị trống, giá trị trùng", () => {
    expect(optionIssues([{ name: "Màu", values: [] }])).toEqual([{ option: 0, message: "Cần ít nhất 1 giá trị" }]);
    expect(optionIssues([{ name: "Màu", values: ["Trắng", ""] }])).toEqual([
      { option: 0, value: 1, message: "Giá trị không được để trống" },
    ]);
    expect(optionIssues([{ name: "Màu", values: ["Trắng", "trắng "] }])).toEqual([
      { option: 0, value: 1, message: "Giá trị trùng với giá trị 1" },
    ]);
  });
});

describe("đổi tên / xoá làm biến thể theo kịp", () => {
  const variants = [v(sel("Điện áp", "1 pha"), sel("Màu", "Trắng")), v(sel("Điện áp", "3 pha"), sel("Màu", "Đen"))];

  it("đổi tên tuỳ chọn", () => {
    const r = renameOptionInSelections(variants, "Màu", "Màu sắc");
    expect(r[0].optionSelections).toEqual([sel("Điện áp", "1 pha"), sel("Màu sắc", "Trắng")]);
    expect(variants[0].optionSelections[1].optionName).toBe("Màu");
  });
  it("đổi tên một giá trị chỉ đổi đúng tuỳ chọn đó", () => {
    const r = renameValueInSelections(variants, "Điện áp", "1 pha", "Một pha");
    expect(r[0].optionSelections).toEqual([sel("Điện áp", "Một pha"), sel("Màu", "Trắng")]);
    expect(r[1].optionSelections).toEqual(variants[1].optionSelections);
  });
  it("bỏ một tuỳ chọn khỏi mọi biến thể", () => {
    const r = stripOptionFromSelections(variants, "Màu");
    expect(r.map((x) => x.optionSelections)).toEqual([[sel("Điện áp", "1 pha")], [sel("Điện áp", "3 pha")]]);
  });
  it("biến thể đang dùng một giá trị", () => {
    expect(variantsUsingValue(variants, "Điện áp", "3 pha")).toEqual([1]);
    expect(variantsUsingValue(variants, "Điện áp", "khác")).toEqual([]);
  });
});

describe("comboIssues", () => {
  it("không có tuỳ chọn: không kiểm", () => {
    expect(comboIssues([], [v()])).toEqual([]);
  });
  it("thiếu lựa chọn cho một tuỳ chọn", () => {
    expect(comboIssues([volt, color], [v(sel("Điện áp", "1 pha"))])).toEqual([{ index: 0, message: "Chọn Màu" }]);
  });
  it("giá trị không còn trong tuỳ chọn", () => {
    expect(comboIssues([volt], [v(sel("Điện áp", "2 pha"))])).toEqual([
      { index: 0, message: 'Giá trị "2 pha" không còn trong Điện áp' },
    ]);
  });
  it("tổ hợp trùng báo ở biến thể sau", () => {
    expect(comboIssues([volt], [v(sel("Điện áp", "1 pha")), v(sel("Điện áp", "1 pha"))])).toEqual([
      { index: 1, message: "Tổ hợp trùng với biến thể 1" },
    ]);
  });
  it("hợp lệ", () => {
    expect(comboIssues([volt], [v(sel("Điện áp", "1 pha")), v(sel("Điện áp", "3 pha"))])).toEqual([]);
  });
});

describe("missingCombos", () => {
  it("liệt kê tổ hợp chưa có biến thể, theo thứ tự tuỳ chọn", () => {
    const r = missingCombos([volt, color], [v(sel("Điện áp", "1 pha"), sel("Màu", "Trắng"))]);
    expect(r).toEqual([
      [sel("Điện áp", "1 pha"), sel("Màu", "Đen")],
      [sel("Điện áp", "3 pha"), sel("Màu", "Trắng")],
      [sel("Điện áp", "3 pha"), sel("Màu", "Đen")],
    ]);
  });
  it("không có tuỳ chọn hoặc tuỳ chọn chưa đủ giá trị: không gợi ý", () => {
    expect(missingCombos([], [])).toEqual([]);
    expect(missingCombos([{ name: "Màu", values: [] }], [])).toEqual([]);
    expect(missingCombos([{ name: "", values: ["a"] }], [])).toEqual([]);
  });
});
