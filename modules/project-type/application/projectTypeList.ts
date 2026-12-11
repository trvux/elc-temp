import { normalize } from "@/shared/lib/search-utils";

import type { ProjectTypeWithCategories } from "../domain/types";

/** Trang Loại công trình (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. Dữ liệu ít nên tải hết rồi lọc ở server Next. */
export const PAGE_SIZE = 20;

export interface ProjectTypeListParams {
  /** `yes`: chỉ loại nổi bật (hiện ở trang chủ). */
  featured: "yes" | null;
  q: string;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseProjectTypeListParams(raw: RawParams): ProjectTypeListParams {
  const page = Number(one(raw.trang));
  return {
    featured: one(raw.nb) === "co" ? "yes" : null,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

const FILTER_KEYS = ["featured", "q"] as const;

export function hasProjectTypeFilter(p: ProjectTypeListParams): boolean {
  return FILTER_KEYS.some((k) => !!p[k]);
}

/** Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 (trừ khi `patch` nói rõ `page`). */
export function projectTypeListHref(
  current: ProjectTypeListParams,
  patch: Partial<ProjectTypeListParams> = {},
): string {
  const filterChanged = FILTER_KEYS.some((k) => k in patch && patch[k] !== current[k]);
  const next = { ...current, page: filterChanged ? 1 : current.page, ...patch };
  const sp = new URLSearchParams();
  if (next.featured) sp.set("nb", "co");
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  const qs = sp.toString();
  return qs ? `/admin/project-types?${qs}` : "/admin/project-types";
}

/** Tìm theo tên và đường dẫn (bỏ dấu), lọc nổi bật, xếp theo thứ tự rồi tên, chia trang. */
export function buildProjectTypeList(all: ProjectTypeWithCategories[], params: ProjectTypeListParams) {
  const term = normalize(params.q);
  const scoped = all.filter((t) => !term || [t.name, t.slug].some((x) => normalize(x).includes(term)));
  const matched = scoped
    .filter((t) => !params.featured || t.isFeatured)
    .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name, "vi"));
  const pageCount = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const page = Math.min(params.page, pageCount);
  return {
    rows: matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: matched.length,
    page,
    pageCount,
    /** Đếm sau khi tìm, chưa tính lọc nổi bật (số trên pill). */
    counts: { all: scoped.length, featured: scoped.filter((t) => t.isFeatured).length },
  };
}
