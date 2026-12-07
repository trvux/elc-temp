import { describe, expect, it } from "vitest";

import { resolvePaneOrder } from "../paneOrder";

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
