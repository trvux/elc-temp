import { normalize } from "@/shared/lib/search-utils";

import type { AttributeDataType, AttributeDefinition } from "../domain/types";

/** Trang Thuộc tính sản phẩm (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. */
export const PAGE_SIZE = 20;
/** `?id=moi`: mở form thêm thuộc tính. */
export const NEW_ID = "moi";
/** `?dm=chung`: chỉ thuộc tính không gắn danh mục nào (áp dụng cho mọi danh mục). */
export const GLOBAL_CATEGORY = "chung";

export const DATA_TYPE_LABELS: Record<AttributeDataType, string> = {
  text: "Văn bản",
  number: "Số",
  boolean: "Có/Không",
  select: "Chọn 1 giá trị",
  multiselect: "Chọn nhiều giá trị",
};

export interface AttributeListParams {
  categoryId: string | null;
  q: string;
  page: number;
  /** Thuộc tính đang mở, hoặc `NEW_ID` khi thêm mới. */
  id: string | null;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseAttributeListParams(raw: RawParams): AttributeListParams {
  const page = Number(one(raw.trang));
  return {
    categoryId: one(raw.dm).trim() || null,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
    id: one(raw.id).trim() || null,
  };
}

/** Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 và đóng chi tiết. */
export function attributeListHref(
  current: AttributeListParams,
  patch: Partial<AttributeListParams> = {},
): string {
  const filterChanged = (["categoryId", "q"] as const).some(
    (k) => k in patch && patch[k] !== current[k],
  );
  const next: AttributeListParams = {
    ...current,
    page: filterChanged ? 1 : current.page,
    id: filterChanged ? null : current.id,
    ...patch,
  };
  const sp = new URLSearchParams();
  if (next.categoryId) sp.set("dm", next.categoryId);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  if (next.id) sp.set("id", next.id);
  const qs = sp.toString();
  return qs ? `/admin/attribute-definitions?${qs}` : "/admin/attribute-definitions";
}

/** Lọc danh mục, tìm (tên, mã, nhóm; bỏ dấu), xếp theo nhóm hiển thị rồi thứ tự, chia trang. */
export function buildAttributeList(all: AttributeDefinition[], params: AttributeListParams) {
  const term = normalize(params.q);
  const inCategory = (d: AttributeDefinition) =>
    !params.categoryId ||
    (params.categoryId === GLOBAL_CATEGORY
      ? d.categoryIds.length === 0
      : d.categoryIds.includes(params.categoryId));
  const matched = all
    .filter(
      (d) =>
        inCategory(d) &&
        (!term || [d.name, d.code, d.groupLabel ?? ""].some((s) => normalize(s).includes(term))),
    )
    .sort(
      (a, b) =>
        (a.groupLabel ?? "").localeCompare(b.groupLabel ?? "", "vi") ||
        a.orderIndex - b.orderIndex ||
        a.name.localeCompare(b.name, "vi"),
    );
  const pageCount = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const page = Math.min(params.page, pageCount);
  return {
    rows: matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: matched.length,
    page,
    pageCount,
  };
}

/** Ô "Giá trị được chọn" gõ mỗi dòng một giá trị (giá trị có thể chứa dấu phẩy, ví dụ 1,5 HP). */
export function parseOptions(text: string): string[] {
  return [...new Set(text.split("\n").map((s) => s.trim()).filter(Boolean))];
}
