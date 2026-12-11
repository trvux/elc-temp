import { normalize } from "@/shared/lib/search-utils";

import type { ProductLine } from "../domain/types";

/** Trang Dòng sản phẩm (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. */
export const PAGE_SIZE = 20;
/** `?id=moi`: mở form thêm dòng mới. */
export const NEW_ID = "moi";

export interface ProductLineListParams {
  brandId: string | null;
  q: string;
  page: number;
  /** Dòng đang mở, hoặc `NEW_ID` khi thêm mới. */
  id: string | null;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseProductLineListParams(raw: RawParams): ProductLineListParams {
  const page = Number(one(raw.trang));
  return {
    brandId: one(raw.hang).trim() || null,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
    id: one(raw.id).trim() || null,
  };
}

/** Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 và đóng chi tiết. */
export function productLineListHref(
  current: ProductLineListParams,
  patch: Partial<ProductLineListParams> = {},
): string {
  const filterChanged = (["brandId", "q"] as const).some(
    (k) => k in patch && patch[k] !== current[k],
  );
  const next: ProductLineListParams = {
    ...current,
    page: filterChanged ? 1 : current.page,
    id: filterChanged ? null : current.id,
    ...patch,
  };
  const sp = new URLSearchParams();
  if (next.brandId) sp.set("hang", next.brandId);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  if (next.id) sp.set("id", next.id);
  const qs = sp.toString();
  return qs ? `/admin/product-lines?${qs}` : "/admin/product-lines";
}

/** Lọc thương hiệu, tìm (tên, mã, tiền tố MPN; bỏ dấu), xếp theo thương hiệu rồi thứ hạng, chia trang. */
export function buildProductLineList(
  all: ProductLine[],
  brands: { id: string; name: string }[],
  params: ProductLineListParams,
) {
  const brandName = new Map(brands.map((b) => [b.id, b.name]));
  const nameOf = (l: ProductLine) => brandName.get(l.brandId) ?? "";
  const term = normalize(params.q);
  const matched = all
    .filter(
      (l) =>
        (!params.brandId || l.brandId === params.brandId) &&
        (!term || [l.name, l.code, ...l.mpnPrefixes].some((s) => normalize(s).includes(term))),
    )
    .sort(
      (a, b) =>
        nameOf(a).localeCompare(nameOf(b), "vi") ||
        a.tierRank - b.tierRank ||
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

/** Ô "Tiền tố MPN" gõ cách nhau bằng dấu phẩy. */
export function parsePrefixes(text: string): string[] {
  return [...new Set(text.split(/[,\n]/).map((s) => s.trim()).filter(Boolean))];
}
