import { normalize } from "@/shared/lib/search-utils";

import { SERVICE_LINE_ORDER, type ServiceLine } from "../domain/line";
import type { Service } from "../domain/types";

/** Trang Dịch vụ (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. Dữ liệu ít nên tải hết rồi lọc ở server Next. */
export const PAGE_SIZE = 20;

export type ServiceStatusFilter = "shown" | "hidden";

export interface ServiceListParams {
  status: ServiceStatusFilter | null;
  line: ServiceLine | null;
  q: string;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseServiceListParams(raw: RawParams): ServiceListParams {
  const page = Number(one(raw.trang));
  const tt = one(raw.tt);
  const mang = one(raw.mang);
  return {
    status: tt === "hien" ? "shown" : tt === "an" ? "hidden" : null,
    line: (SERVICE_LINE_ORDER as readonly string[]).includes(mang) ? (mang as ServiceLine) : null,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

const FILTER_KEYS = ["status", "line", "q"] as const;

/** Có bộ lọc nào đang bật (ngoài trang). */
export function hasServiceFilter(p: ServiceListParams): boolean {
  return FILTER_KEYS.some((k) => !!p[k]);
}

/** Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 (trừ khi `patch` nói rõ `page`). */
export function serviceListHref(
  current: ServiceListParams,
  patch: Partial<ServiceListParams> = {},
): string {
  const filterChanged = FILTER_KEYS.some((k) => k in patch && patch[k] !== current[k]);
  const next = { ...current, page: filterChanged ? 1 : current.page, ...patch };
  const sp = new URLSearchParams();
  if (next.status) sp.set("tt", next.status === "shown" ? "hien" : "an");
  if (next.line) sp.set("mang", next.line);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  const qs = sp.toString();
  return qs ? `/admin/services?${qs}` : "/admin/services";
}

export interface ServiceListView {
  rows: Service[];
  total: number;
  page: number;
  pageCount: number;
  /** Đếm sau khi tìm và lọc mảng, chưa tính trạng thái (số trên pill). */
  counts: { all: number; shown: number; hidden: number };
}

/** Tìm theo tên và đường dẫn (bỏ dấu), lọc, sắp theo thứ tự rồi tên, chia trang. */
export function buildServiceList(all: Service[], params: ServiceListParams): ServiceListView {
  const term = normalize(params.q);
  const scoped = all.filter((s) => {
    if (term && ![s.title, s.slug].some((x) => normalize(x).includes(term))) return false;
    if (params.line && s.line !== params.line) return false;
    return true;
  });
  const counts = {
    all: scoped.length,
    shown: scoped.filter((s) => s.isPublished).length,
    hidden: scoped.filter((s) => !s.isPublished).length,
  };
  const matched = scoped
    .filter((s) => !params.status || (params.status === "shown" ? s.isPublished : !s.isPublished))
    .sort((a, b) => a.orderIndex - b.orderIndex || a.title.localeCompare(b.title, "vi"));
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
