import { describe, expect, it } from "vitest";

import type { ProductLine } from "../../domain/types";
import {
  buildProductLineList,
  NEW_ID,
  PAGE_SIZE,
  parsePrefixes,
  parseProductLineListParams,
  productLineListHref,
} from "../productLineList";

const line = (id: string, patch: Partial<ProductLine> = {}): ProductLine => ({
  id,
  brandId: "d",
  categoryId: null,
  code: id,
  name: `Dòng ${id}`,
  tierRank: 0,
  description: null,
  mpnPrefixes: [],
  createdAt: "",
  updatedAt: "",
  deletedAt: null,
  ...patch,
});
const BRANDS = [
  { id: "d", name: "Daikin" },
  { id: "c", name: "Casper" },
];
const params = (raw: Record<string, string> = {}) => parseProductLineListParams(raw);
const ids = (all: ProductLine[], raw: Record<string, string> = {}) =>
  buildProductLineList(all, BRANDS, params(raw)).rows.map((r) => r.id);

describe("danh sách dòng sản phẩm (#197)", () => {
  const all = [
    line("z", { tierRank: 2, mpnPrefixes: ["FTKZ"] }),
    line("b", { tierRank: 1, name: "Tiêu chuẩn" }),
    line("k", { brandId: "c", tierRank: 5 }),
  ];

  it("xếp theo tên thương hiệu rồi thứ hạng", () => {
    expect(ids(all)).toEqual(["k", "b", "z"]);
  });

  it("lọc theo thương hiệu; tìm theo tên (bỏ dấu), mã, tiền tố MPN", () => {
    expect(ids(all, { hang: "d" })).toEqual(["b", "z"]);
    expect(ids(all, { q: "tieu chuan" })).toEqual(["b"]);
    expect(ids(all, { q: "ftkz" })).toEqual(["z"]);
  });

  it("chia trang, trang vượt quá thì về trang cuối", () => {
    const many = Array.from({ length: PAGE_SIZE + 1 }, (_, i) => line(`n${i}`, { tierRank: i }));
    const view = buildProductLineList(many, BRANDS, params({ trang: "9" }));
    expect([view.page, view.pageCount, view.total, view.rows.length]).toEqual([
      2,
      2,
      PAGE_SIZE + 1,
      1,
    ]);
  });

  it("href: đổi bộ lọc thì về trang 1 và đóng chi tiết", () => {
    const cur = params({ q: "ft", trang: "2", id: "z" });
    expect(productLineListHref(cur)).toBe("/admin/product-lines?q=ft&trang=2&id=z");
    expect(productLineListHref(cur, { brandId: "d" })).toBe("/admin/product-lines?hang=d&q=ft");
    expect(productLineListHref(params(), { id: NEW_ID })).toBe("/admin/product-lines?id=moi");
  });

  it("tiền tố MPN: tách theo dấu phẩy, bỏ trống và trùng", () => {
    expect(parsePrefixes(" FTF, FTC ,,FTF\n")).toEqual(["FTF", "FTC"]);
    expect(parsePrefixes("  ")).toEqual([]);
  });
});
