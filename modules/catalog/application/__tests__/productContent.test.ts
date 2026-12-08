import { describe, expect, it } from "vitest";

import {
  HIGHLIGHT_MAX_LEN,
  MAX_HIGHLIGHTS,
  addHighlight,
  cleanHighlights,
  isDocEmpty,
  moveHighlight,
  removeHighlight,
  setHighlight,
} from "../productContent";

describe("cleanHighlights (trước khi Lưu)", () => {
  it("cắt khoảng trắng, bỏ dòng trống và trùng (không phân biệt hoa thường)", () => {
    expect(cleanHighlights(["  Tiết kiệm điện ", "", "tiết kiệm điện", "  ", "Êm ái"])).toEqual([
      "Tiết kiệm điện",
      "Êm ái",
    ]);
  });
  it("cắt ở MAX_HIGHLIGHTS", () => {
    const many = Array.from({ length: MAX_HIGHLIGHTS + 3 }, (_, i) => `Ý ${i}`);
    expect(cleanHighlights(many)).toHaveLength(MAX_HIGHLIGHTS);
  });
  it("cắt dòng quá dài", () => {
    expect(cleanHighlights(["a".repeat(HIGHLIGHT_MAX_LEN + 20)])[0]).toHaveLength(HIGHLIGHT_MAX_LEN);
  });
  it("null hoặc undefined thì ra mảng rỗng", () => {
    expect(cleanHighlights(null)).toEqual([]);
    expect(cleanHighlights(undefined)).toEqual([]);
  });
});

describe("sửa danh sách khi đang gõ (giữ nguyên chữ)", () => {
  it("setHighlight giữ dấu cách cuối", () => {
    expect(setHighlight(["a"], 0, "Êm ái ")).toEqual(["Êm ái "]);
  });
  it("addHighlight thêm dòng trống ở cuối, dừng ở MAX_HIGHLIGHTS", () => {
    expect(addHighlight(["a"])).toEqual(["a", ""]);
    const full = Array.from({ length: MAX_HIGHLIGHTS }, (_, i) => `x${i}`);
    expect(addHighlight(full)).toHaveLength(MAX_HIGHLIGHTS);
  });
  it("removeHighlight và moveHighlight", () => {
    expect(removeHighlight(["a", "b", "c"], 1)).toEqual(["a", "c"]);
    expect(moveHighlight(["a", "b", "c"], 2, 1)).toEqual(["a", "c", "b"]);
    expect(moveHighlight(["a", "b"], 0, -1)).toEqual(["a", "b"]);
  });
});

describe("isDocEmpty", () => {
  it("rỗng: null, chuỗi rỗng, doc không nội dung, chỉ đoạn trống", () => {
    expect(isDocEmpty(null)).toBe(true);
    expect(isDocEmpty("")).toBe(true);
    expect(isDocEmpty({})).toBe(true);
    expect(isDocEmpty({ type: "doc", content: [{ type: "paragraph" }] })).toBe(true);
  });
  it("có chữ hoặc ảnh hoặc bảng thì không rỗng", () => {
    expect(isDocEmpty({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x" }] }] })).toBe(false);
    expect(isDocEmpty({ type: "doc", content: [{ type: "image", attrs: { src: "u" } }] })).toBe(false);
  });
});
