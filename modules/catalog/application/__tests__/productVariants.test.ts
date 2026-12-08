import { describe, expect, it } from "vitest";

import {
  applyDerivedDiscount,
  canAddVariant,
  canRemoveVariant,
  componentIssues,
  removeVariantFixComponents,
  discountPercent,
  newVariant,
  nextDefaultAfterRemove,
  normalizeDefault,
  optionLabel,
  variantIssues,
} from "../productVariants";

type Over = Partial<{
  mpn: string;
  sku: string;
  originalPrice: number;
  salePrice: number | null;
  isDefault: boolean;
  components: unknown[];
}>;

const v = (over: Over = {}) => ({
  mpn: "A1",
  sku: "",
  originalPrice: 1000,
  salePrice: null as number | null,
  isDefault: false,
  components: [] as unknown[],
  ...over,
});

describe("discountPercent", () => {
  it("giá bán thấp hơn giá gốc: làm tròn 1 chữ số thập phân", () => {
    expect(discountPercent(20390400, 18759000)).toBe(8);
    expect(discountPercent(1000, 667)).toBe(33.3);
  });
  it("không có giá bán, giá bán 0, bằng hoặc cao hơn giá gốc: 0", () => {
    expect(discountPercent(1000, null)).toBe(0);
    expect(discountPercent(1000, undefined)).toBe(0);
    expect(discountPercent(1000, 0)).toBe(0);
    expect(discountPercent(1000, 1000)).toBe(0);
    expect(discountPercent(1000, 1500)).toBe(0);
  });
  it("giá gốc 0 (liên hệ giá): 0", () => {
    expect(discountPercent(0, 500)).toBe(0);
  });
});

describe("variantIssues", () => {
  it("hợp lệ: không có lỗi", () => {
    expect(variantIssues([v({ mpn: "A", isDefault: true }), v({ mpn: "B", sku: "S2" })])).toEqual([]);
  });
  it("MPN trùng (không phân biệt hoa thường, bỏ khoảng trắng): báo ở biến thể sau", () => {
    const r = variantIssues([v({ mpn: "FTKB25" }), v({ mpn: " ftkb25 " })]);
    expect(r).toEqual([{ index: 1, field: "mpn", message: "MPN trùng với biến thể 1" }]);
  });
  it("SKU trùng báo ở biến thể sau; SKU trống không tính trùng", () => {
    expect(variantIssues([v({ mpn: "A", sku: "S" }), v({ mpn: "B", sku: "s" })])).toEqual([
      { index: 1, field: "sku", message: "SKU trùng với biến thể 1" },
    ]);
    expect(variantIssues([v({ mpn: "A", sku: "" }), v({ mpn: "B", sku: "  " })])).toEqual([]);
  });
  it("giá bán cao hơn giá gốc", () => {
    expect(variantIssues([v({ originalPrice: 1000, salePrice: 1200 })])).toEqual([
      { index: 0, field: "salePrice", message: "Giá bán không được cao hơn giá gốc" },
    ]);
  });
  it("giá âm", () => {
    expect(variantIssues([v({ originalPrice: -1 })])).toEqual([
      { index: 0, field: "originalPrice", message: "Giá gốc không được nhỏ hơn 0" },
    ]);
    expect(variantIssues([v({ salePrice: -5 })])).toEqual([
      { index: 0, field: "salePrice", message: "Giá bán không được nhỏ hơn 0" },
    ]);
  });
  it("giá bán 0 hoặc trống là không giảm giá, không báo lỗi", () => {
    expect(variantIssues([v({ salePrice: 0 }), v({ mpn: "B", salePrice: null })])).toEqual([]);
  });
});

describe("normalizeDefault", () => {
  it("đúng một mặc định: giữ nguyên", () => {
    expect(normalizeDefault([{ isDefault: false }, { isDefault: true }])).toEqual([false, true]);
  });
  it("không có mặc định: biến thể đang bán đầu tiên", () => {
    expect(
      normalizeDefault([
        { isDefault: false, isActive: false },
        { isDefault: false, isActive: true },
      ]),
    ).toEqual([false, true]);
  });
  it("không có biến thể đang bán: biến thể đầu", () => {
    expect(normalizeDefault([{ isDefault: false, isActive: false }])).toEqual([true]);
  });
  it("nhiều mặc định: giữ cái đầu", () => {
    expect(normalizeDefault([{ isDefault: true }, { isDefault: true }])).toEqual([true, false]);
  });
});

describe("nextDefaultAfterRemove", () => {
  it("xoá biến thể không phải mặc định: mặc định giữ nguyên (vị trí dịch nếu đứng sau)", () => {
    expect(nextDefaultAfterRemove([false, true, false], 0)).toBe(0);
    expect(nextDefaultAfterRemove([false, true, false], 2)).toBe(1);
  });
  it("xoá biến thể mặc định: biến thể đầu còn lại", () => {
    expect(nextDefaultAfterRemove([true, false, false], 0)).toBe(0);
    expect(nextDefaultAfterRemove([false, false, true], 2)).toBe(0);
  });
});

describe("canRemoveVariant / canAddVariant", () => {
  it("không xoá biến thể cuối cùng", () => {
    expect(canRemoveVariant([v()])).toBe(false);
    expect(canRemoveVariant([v(), v()])).toBe(true);
  });
  it("xoá được khi có bộ: số thứ tự linh kiện được sửa theo", () => {
    expect(canRemoveVariant([v(), v({ components: [{}] })])).toBe(true);
  });
  it("luôn thêm được biến thể", () => {
    expect(canAddVariant()).toBe(true);
  });
});

describe("newVariant / optionLabel", () => {
  it("biến thể mới: còn hàng, đang bán, không mặc định, thứ tự theo vị trí", () => {
    const n = newVariant(2);
    expect(n).toMatchObject({
      mpn: "",
      sku: "",
      isDefault: false,
      isComponentOnly: false,
      stockStatus: "in_stock",
      originalPrice: 0,
      salePrice: null,
      discountPercent: 0,
      isActive: true,
      orderIndex: 2,
      optionSelections: [],
      components: [],
    });
  });
  it("nhãn tuỳ chọn", () => {
    expect(optionLabel([])).toBe("");
    expect(
      optionLabel([
        { optionName: "Công suất", value: "1HP" },
        { optionName: "Màu", value: "Trắng" },
      ]),
    ).toBe("Công suất: 1HP · Màu: Trắng");
  });
});

const c = (componentIndex: number, quantity = 1) => ({ componentIndex, quantity, role: null });
type WithComps = { components: { componentIndex: number; quantity: number; role: string | null }[] };
const b = (...components: WithComps["components"]): WithComps => ({ components });

describe("removeVariantFixComponents", () => {
  it("bỏ linh kiện trỏ tới biến thể bị xoá, dịch số thứ tự phía sau", () => {
    const list = [b(c(1), c(2)), b(), b()];
    const r = removeVariantFixComponents(list, 1);
    expect(r).toHaveLength(2);
    expect(r[0].components).toEqual([c(1)]);
  });
  it("xoá biến thể đứng trước linh kiện: số thứ tự giảm 1", () => {
    const r = removeVariantFixComponents([b(), b(c(2)), b()], 0);
    expect(r[0].components).toEqual([c(1)]);
  });
});

describe("componentIssues", () => {
  it("hợp lệ", () => {
    expect(componentIssues([b(c(1, 2)), b()])).toEqual([]);
  });
  it("tự chứa chính nó", () => {
    expect(componentIssues([b(c(0)), b()])).toEqual([{ index: 0, message: "Bộ không được chứa chính nó" }]);
  });
  it("linh kiện cũng là một bộ: chỉ cho một cấp", () => {
    expect(componentIssues([b(c(1)), b(c(2)), b()])).toEqual([
      { index: 0, message: "Linh kiện 2 cũng là một bộ, chỉ cho một cấp" },
    ]);
  });
  it("chọn một linh kiện hai lần, số lượng dưới 1, trỏ ra ngoài", () => {
    expect(componentIssues([b(c(1), c(1)), b()])).toEqual([{ index: 0, message: "Linh kiện 2 bị chọn hai lần" }]);
    expect(componentIssues([b(c(1, 0)), b()])).toEqual([{ index: 0, message: "Số lượng tối thiểu là 1" }]);
    expect(componentIssues([b(c(5)), b()])).toEqual([{ index: 0, message: "Linh kiện không còn tồn tại" }]);
  });
});

describe("applyDerivedDiscount", () => {
  it("tính lại % giảm theo giá hiện có cho mọi biến thể", () => {
    const r = applyDerivedDiscount([
      { originalPrice: 1000, salePrice: null, discountPercent: 8 },
      { originalPrice: 1000, salePrice: 920, discountPercent: 0 },
    ]);
    expect(r.map((x) => x.discountPercent)).toEqual([0, 8]);
  });
});
