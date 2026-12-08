/**
 * Logic thuần của nhóm "Giá và biến thể" trên trang sửa sản phẩm (không React, không gọi mạng).
 * Luật khớp elc-go: giá bán 0 hoặc trống nghĩa là không giảm giá (DisplayPrice lấy giá gốc);
 * `discount_percent` là số thực, dữ liệu cũ lưu dạng 8.00.
 */
import { VARIANT_STOCK_STATUS } from "../domain/constants";

export type VariantIssue = {
  index: number;
  field: "mpn" | "sku" | "originalPrice" | "salePrice";
  message: string;
};

type VariantLike = {
  mpn: string;
  sku?: string | null;
  originalPrice: number;
  salePrice?: number | null;
  components?: unknown[];
};

/** % giảm tự tính từ giá gốc và giá bán, làm tròn 1 chữ số thập phân. Không giảm giá thì 0. */
export function discountPercent(original: number, sale: number | null | undefined): number {
  if (!sale || sale <= 0 || original <= 0 || sale >= original) return 0;
  return Math.round(((original - sale) / original) * 1000) / 10;
}

const key = (s: string | null | undefined) => (s ?? "").trim().toLowerCase();

/** Lỗi chéo giữa các biến thể và lỗi giá. Trùng thì báo ở biến thể đứng sau. */
export function variantIssues(variants: VariantLike[]): VariantIssue[] {
  const issues: VariantIssue[] = [];
  const seenMpn = new Map<string, number>();
  const seenSku = new Map<string, number>();

  variants.forEach((variant, index) => {
    const mpn = key(variant.mpn);
    if (mpn) {
      const first = seenMpn.get(mpn);
      if (first === undefined) seenMpn.set(mpn, index);
      else issues.push({ index, field: "mpn", message: `MPN trùng với biến thể ${first + 1}` });
    }

    const sku = key(variant.sku);
    if (sku) {
      const first = seenSku.get(sku);
      if (first === undefined) seenSku.set(sku, index);
      else issues.push({ index, field: "sku", message: `SKU trùng với biến thể ${first + 1}` });
    }

    if (variant.originalPrice < 0) {
      issues.push({ index, field: "originalPrice", message: "Giá gốc không được nhỏ hơn 0" });
    }
    const sale = variant.salePrice ?? 0;
    if (sale < 0) {
      issues.push({ index, field: "salePrice", message: "Giá bán không được nhỏ hơn 0" });
    } else if (sale > 0 && sale > variant.originalPrice) {
      issues.push({ index, field: "salePrice", message: "Giá bán không được cao hơn giá gốc" });
    }
  });

  return issues;
}

/** Cờ mặc định sau chuẩn hoá: đúng một biến thể mặc định (giữ cái đầu; thiếu thì lấy cái đang bán đầu tiên). */
export function normalizeDefault(variants: { isDefault: boolean; isActive?: boolean }[]): boolean[] {
  const first = variants.findIndex((v) => v.isDefault);
  if (first >= 0) return variants.map((_, i) => i === first);
  const active = variants.findIndex((v) => v.isActive !== false);
  const pick = active >= 0 ? active : 0;
  return variants.map((_, i) => i === pick);
}

/** Vị trí biến thể mặc định (theo mảng SAU khi xoá) khi xoá biến thể `removed` khỏi mảng cờ `flags`. */
export function nextDefaultAfterRemove(flags: boolean[], removed: number): number {
  const current = flags.findIndex(Boolean);
  if (current === removed) return 0;
  return current > removed ? current - 1 : current;
}

/** Không xoá biến thể cuối cùng (Go từ chối 0 biến thể) và không xoá khi có bộ, vì bộ trỏ theo số thứ tự. */
export function canRemoveVariant(variants: { components?: unknown[] }[]): boolean {
  if (variants.length <= 1) return false;
  return !variants.some((v) => (v.components?.length ?? 0) > 0);
}

/** Sản phẩm có tuỳ chọn thì mỗi biến thể phải ứng một tổ hợp; chưa dựng phần đó nên chưa cho thêm. */
export function canAddVariant(options: unknown[] | undefined): boolean {
  return !options || options.length === 0;
}

export function newVariant(orderIndex: number) {
  return {
    mpn: "",
    sku: "",
    gtin: "",
    isDefault: false,
    isComponentOnly: false,
    stockStatus: VARIANT_STOCK_STATUS.IN_STOCK,
    originalPrice: 0,
    salePrice: null as number | null,
    discountPercent: 0,
    weight: null as number | null,
    isActive: true,
    orderIndex,
    optionSelections: [] as { optionName: string; value: string }[],
    components: [] as { componentIndex: number; quantity: number; role?: string | null }[],
  };
}

/** Nhãn chỉ đọc cho tổ hợp tuỳ chọn của biến thể, ví dụ "Công suất: 1HP · Màu: Trắng". */
export function optionLabel(selections: { optionName: string; value: string }[]): string {
  return selections.map((s) => `${s.optionName}: ${s.value}`).join(" · ");
}
