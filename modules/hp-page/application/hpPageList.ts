import { normalize } from "@/shared/lib/search-utils";

import type { HpPage } from "../domain";

/** Trang Trang công suất (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. */
export const PAGE_SIZE = 20;

export interface HpPageListParams {
  q: string;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseHpPageListParams(raw: RawParams): HpPageListParams {
  const page = Number(one(raw.trang));
  return {
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** Link tới danh sách với tham số mới. Đổi từ khoá thì về trang 1 (trừ khi `patch` nói rõ `page`). */
export function hpPageListHref(
  current: HpPageListParams,
  patch: Partial<HpPageListParams> = {},
): string {
  const filterChanged = "q" in patch && patch.q !== current.q;
  const next = { ...current, page: filterChanged ? 1 : current.page, ...patch };
  const sp = new URLSearchParams();
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  const qs = sp.toString();
  return qs ? `/admin/hp-pages?${qs}` : "/admin/hp-pages";
}

export interface HpPageListView {
  rows: HpPage[];
  total: number;
  page: number;
  pageCount: number;
}

/** Tìm theo tên và đường dẫn (bỏ dấu), sắp theo thứ tự rồi tên, chia trang. */
export function buildHpPageList(all: HpPage[], params: HpPageListParams): HpPageListView {
  const term = normalize(params.q);
  const matched = all
    .filter((p) => !term || [p.name, p.slug].some((s) => normalize(s).includes(term)))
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
  };
}
