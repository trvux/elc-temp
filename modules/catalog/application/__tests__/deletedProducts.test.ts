import { describe, expect, it } from "vitest";

import { deletedOnly } from "../deletedProducts";

const p = (id: string, deletedAt: string | null) => ({ id, deletedAt });

describe("deletedOnly", () => {
  it("chỉ giữ sản phẩm đã xoá, xoá gần nhất lên đầu", () => {
    const rows = [p("a", null), p("b", "2026-12-01T00:00:00Z"), p("c", "2026-12-07T00:00:00Z")];
    expect(deletedOnly(rows).map((r) => r.id)).toEqual(["c", "b"]);
  });
  it("không có gì đã xoá thì rỗng", () => {
    expect(deletedOnly([p("a", null)])).toEqual([]);
  });
});
