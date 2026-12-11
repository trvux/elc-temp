import { describe, expect, it } from "vitest";

import { resolvePaneOrder, slotSpans, swapPanes } from "../paneOrder";

const DEFAULTS = ["a", "b", "c", "d"];

describe("resolvePaneOrder", () => {
  it("chưa lưu gì thì dùng thứ tự mặc định", () => {
    expect(resolvePaneOrder(undefined, DEFAULTS)).toEqual(DEFAULTS);
  });
  it("theo thứ tự đã lưu", () => {
    expect(resolvePaneOrder("c,a,d,b", DEFAULTS)).toEqual(["c", "a", "d", "b"]);
  });
  it("bỏ id lạ và id trùng; pane mới (chưa có trong bản lưu) nối vào đúng chỗ mặc định cuối", () => {
    expect(resolvePaneOrder("c,x,c,a", DEFAULTS)).toEqual(["c", "a", "b", "d"]);
  });
});

describe("swapPanes", () => {
  it("đổi chỗ hai pane, các pane khác đứng yên", () => {
    expect(swapPanes(["a", "b", "c", "d"], "a", "c")).toEqual([
      "c",
      "b",
      "a",
      "d",
    ]);
  });
  it("thả vào chính nó hoặc id lạ thì giữ nguyên", () => {
    expect(swapPanes(["a", "b"], "a", "a")).toEqual(["a", "b"]);
    expect(swapPanes(["a", "b"], "a", "x")).toEqual(["a", "b"]);
  });
});

describe("slotSpans", () => {
  it("khổ ô theo thứ tự mặc định, bỏ pane đang ẩn", () => {
    const spans: Record<string, number> = { a: 2, b: 1, d: 3 };
    expect(slotSpans(["a", "b", "c", "d"], (id) => spans[id])).toEqual([
      2, 1, 3,
    ]);
  });
});
