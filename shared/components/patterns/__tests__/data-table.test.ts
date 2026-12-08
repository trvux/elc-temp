import { describe, expect, it } from "vitest";

import { pageItems } from "../data-table";

describe("pageItems", () => {
  it("ít trang thì hiện hết", () => {
    expect(pageItems(1, 3)).toEqual([1, 2, 3]);
  });
  it("nhiều trang: đầu, cuối, hai bên trang đang xem, dấu … ở chỗ bị bỏ", () => {
    expect(pageItems(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(pageItems(1, 10)).toEqual([1, 2, null, 10]);
    expect(pageItems(10, 10)).toEqual([1, null, 9, 10]);
    expect(pageItems(3, 10)).toEqual([1, 2, 3, 4, null, 10]);
  });
});
