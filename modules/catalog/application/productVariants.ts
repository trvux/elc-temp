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

/** Không xoá biến thể cuối cùng (Go từ chối 0 biến thể). */
export function canRemoveVariant(variants: unknown[]): boolean {
  return variants.length > 1;
}

/** Thêm biến thể luôn được; sản phẩm có tuỳ chọn thì biến thể mới phải chọn tổ hợp (kiểm lúc Lưu). */
export function canAddVariant(): boolean {
  return true;
}

type ComponentLike = { componentIndex: number; quantity: number; role?: string | null };

/** Xoá biến thể `index`: bỏ linh kiện trỏ tới nó và dịch số thứ tự của các linh kiện đứng sau. */
export function removeVariantFixComponents<T extends { components?: ComponentLike[] }>(variants: T[], index: number): T[] {
  return variants
    .filter((_, i) => i !== index)
    .map((v) => ({
      ...v,
      components: (v.components ?? [])
        .filter((c) => c.componentIndex !== index)
        .map((c) => (c.componentIndex > index ? { ...c, componentIndex: c.componentIndex - 1 } : c)),
    }));
}

/** Bộ linh kiện chỉ một cấp: không tự chứa mình, linh kiện không phải là bộ, không chọn trùng, số lượng ≥ 1. */
export function componentIssues(variants: { components?: ComponentLike[] }[]): { index: number; message: string }[] {
  const issues: { index: number; message: string }[] = [];
  variants.forEach((variant, index) => {
    const seen = new Set<number>();
    for (const c of variant.components ?? []) {
      const target = variants[c.componentIndex];
      if (c.componentIndex === index) issues.push({ index, message: "Bộ không được chứa chính nó" });
      else if (!target) issues.push({ index, message: "Linh kiện không còn tồn tại" });
      else if ((target.components?.length ?? 0) > 0) {
        issues.push({ index, message: `Linh kiện ${c.componentIndex + 1} cũng là một bộ, chỉ cho một cấp` });
      } else if (seen.has(c.componentIndex)) {
        issues.push({ index, message: `Linh kiện ${c.componentIndex + 1} bị chọn hai lần` });
      }
      seen.add(c.componentIndex);
      if (!(c.quantity >= 1)) issues.push({ index, message: "Số lượng tối thiểu là 1" });
    }
  });
  return issues;
}

/** % giảm là số suy ra từ giá: tính lại cho mọi biến thể trước khi lưu để không lệch giá hiển thị. */
export function applyDerivedDiscount<T extends { originalPrice: number; salePrice?: number | null }>(
  variants: T[],
): (T & { discountPercent: number })[] {
  return variants.map((v) => ({ ...v, discountPercent: discountPercent(v.originalPrice, v.salePrice) }));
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
