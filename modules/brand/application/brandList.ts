import { normalize } from "@/shared/lib/search-utils";

import type { Brand } from "../domain/types";

/** Trang Thương hiệu (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. */
export const PAGE_SIZE = 20;
const FEATURED_PARAM = "noi-bat";

export interface BrandListParams {
  featured: boolean;
  q: string;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseBrandListParams(raw: RawParams): BrandListParams {
  const page = Number(one(raw.trang));
  return {
    featured: one(raw.loc) === FEATURED_PARAM,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 (trừ khi `patch` nói rõ `page`). */
export function brandListHref(
  current: BrandListParams,
  patch: Partial<BrandListParams> = {},
): string {
  const filterChanged = (["featured", "q"] as const).some(
    (k) => k in patch && patch[k] !== current[k],
  );
  const next = { ...current, page: filterChanged ? 1 : current.page, ...patch };
  const sp = new URLSearchParams();
  if (next.featured) sp.set("loc", FEATURED_PARAM);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  const qs = sp.toString();
  return qs ? `/admin/brands?${qs}` : "/admin/brands";
}

export interface BrandListView {
  rows: Brand[];
  total: number;
  page: number;
  pageCount: number;
  /** Đếm sau khi tìm (số trên pill). */
  counts: { all: number; featured: number };
}

/** Tìm theo tên và đường dẫn (bỏ dấu), lọc nổi bật, sắp theo thứ tự rồi tên, chia trang. */
export function buildBrandList(all: Brand[], params: BrandListParams): BrandListView {
  const term = normalize(params.q);
  const scoped = all.filter(
    (b) => !term || [b.name, b.slug].some((s) => normalize(s).includes(term)),
  );
  const counts = { all: scoped.length, featured: scoped.filter((b) => b.isFeatured).length };
  const matched = scoped
    .filter((b) => !params.featured || b.isFeatured)
    .sort(
      (a, b) =>
        (a.orderIndex ?? 0) - (b.orderIndex ?? 0) || a.name.localeCompare(b.name, "vi"),
    );
  const pageCount = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const page = Math.min(params.page, pageCount);
  return {
    rows: matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: matched.length,
    page,
    pageCount,
    counts,
  };
}
