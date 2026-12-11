import { describe, expect, it } from "vitest";

import type { ProductWithRelations } from "../../domain/types";
import {
  PAGE_SIZE,
  parseProductListParams,
  priceLabel,
  productListHref,
  thumbOf,
  toProductFilter,
  type ProductListParams,
} from "../productList";

const BASE: ProductListParams = { status: null, category: null, brand: null, q: "", page: 1 };
const CAT = "db74c68a-3e74-4cb8-8ed9-8ab439876df5";
const BRAND = "c596457f-52bd-4284-8e6d-929e7a978716";

describe("parseProductListParams", () => {
  it("đọc tham số hợp lệ", () => {
    expect(
      parseProductListParams({
        "trang-thai": "cho-duyet",
        "danh-muc": CAT,
        hang: BRAND,
        q: " ftky ",
        trang: "3",
      }),
    ).toEqual({ status: "proposed", category: CAT, brand: BRAND, q: "ftky", page: 3 });
  });

  it("bỏ giá trị lạ: trạng thái không có, id không phải uuid, trang không hợp lệ", () => {
    expect(
      parseProductListParams({ "trang-thai": "xoa", "danh-muc": "abc", hang: "1;drop", trang: "-2" }),
    ).toEqual(BASE);
    expect(parseProductListParams({ trang: "1.5" }).page).toBe(1);
  });

  it("lấy giá trị đầu khi tham số lặp", () => {
    expect(parseProductListParams({ q: ["a", "b"] }).q).toBe("a");
  });
});

describe("productListHref", () => {
  it("không tham số thì về gốc", () => {
    expect(productListHref(BASE)).toBe("/admin/products");
  });

  it("ghi đủ tham số khác mặc định", () => {
    expect(
      productListHref(BASE, { status: "draft", category: CAT, brand: BRAND, q: "daikin", page: 2 }),
    ).toBe(`/admin/products?trang-thai=nhap&danh-muc=${CAT}&hang=${BRAND}&q=daikin&trang=2`);
  });

  it("đổi bộ lọc thì về trang 1", () => {
    const cur = { ...BASE, page: 4 };
    expect(productListHref(cur, { brand: BRAND })).toBe(`/admin/products?hang=${BRAND}`);
  });

  it("chỉ đổi trang thì giữ bộ lọc", () => {
    const cur = { ...BASE, status: "published" as const, page: 2 };
    expect(productListHref(cur, { page: 3 })).toBe("/admin/products?trang-thai=dang-hien&trang=3");
  });

  it("parse lại link ra đúng tham số", () => {
    const p: ProductListParams = { status: "archived", category: CAT, brand: null, q: "máy lạnh", page: 2 };
    const sp = new URL(productListHref(p), "http://x").searchParams;
    expect(parseProductListParams(Object.fromEntries(sp))).toEqual(p);
  });
});

describe("toProductFilter", () => {
  it("chuyển sang bộ lọc Go: limit/offset theo trang, mới nhất trước", () => {
    expect(
      toProductFilter({ status: "draft", category: CAT, brand: BRAND, q: "ftky", page: 3 }),
    ).toEqual({
      status: "draft",
      categoryId: CAT,
      brandId: BRAND,
      search: "ftky",
      limit: PAGE_SIZE,
      offset: 2 * PAGE_SIZE,
      sortBy: "newest",
    });
  });

  it("bỏ trống thì không gửi", () => {
    expect(toProductFilter(BASE)).toEqual({ limit: PAGE_SIZE, offset: 0, sortBy: "newest" });
  });
});

function product(over: Partial<ProductWithRelations> = {}): ProductWithRelations {
  return {
    id: "p",
    name: "Máy lạnh",
    nameAlign: "left",
    slug: "may-lanh",
    description: null,
    images: [],
    isFeatured: false,
    status: "published",
    orderIndex: 0,
    categoryId: CAT,
    brandId: BRAND,
    createdAt: "",
    updatedAt: "",
    deletedAt: null,
    ...over,
  };
}

describe("priceLabel", () => {
  it("một giá", () => {
    expect(priceLabel(product({ displayPrice: 9342593, priceMin: 9342593, priceMax: 9342593 }))).toBe(
      "9.343.000\u00a0₫",
    );
  });

  it("nhiều biến thể khác giá: hiện khoảng", () => {
    expect(priceLabel(product({ displayPrice: 10_000_000, priceMin: 10_000_000, priceMax: 12_500_000 }))).toBe(
      "10.000.000 – 12.500.000\u00a0₫",
    );
  });

  it("chưa có giá", () => {
    expect(priceLabel(product({ displayPrice: 0 }))).toBe("Liên hệ");
    expect(priceLabel(product())).toBe("Liên hệ");
  });
});

describe("thumbOf", () => {
  it("ưu tiên bản cắt vuông", () => {
    expect(
      thumbOf(product({ images: [{ url: "a.webp", cropVariants: { "1:1": "a-1x1.webp" } }] })),
    ).toBe("a-1x1.webp");
    expect(thumbOf(product({ images: [{ url: "a.webp" }] }))).toBe("a.webp");
    expect(thumbOf(product())).toBe("");
  });
});
