import { normalize } from "@/shared/lib/search-utils";

import type { ProjectWithCategory } from "../domain/types";

/** Trang Dự án (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. Dữ liệu ít nên tải hết rồi lọc ở server Next. */
export const PAGE_SIZE = 20;

export type ProjectStatusFilter = "shown" | "hidden";
export type ProjectCondition = "new" | "used";

export interface ProjectListParams {
  status: ProjectStatusFilter | null;
  featured: boolean;
  type: string;
  group: string;
  category: string;
  line: string;
  service: string;
  condition: ProjectCondition | null;
  q: string;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseProjectListParams(raw: RawParams): ProjectListParams {
  const page = Number(one(raw.trang));
  const tt = one(raw.tt);
  const cond = one(raw.tinhtrang);
  return {
    status: tt === "hien" ? "shown" : tt === "an" ? "hidden" : null,
    featured: one(raw.nb) === "1",
    type: one(raw.loai),
    group: one(raw.nhom),
    category: one(raw.dm),
    line: one(raw.mang),
    service: one(raw.dv),
    condition: cond === "new" || cond === "used" ? cond : null,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

const FILTER_KEYS = [
  "status",
  "featured",
  "type",
  "group",
  "category",
  "line",
  "service",
  "condition",
  "q",
] as const;

/** Có bộ lọc nào đang bật (ngoài trang). */
export function hasProjectFilter(p: ProjectListParams): boolean {
  return FILTER_KEYS.some((k) => !!p[k]);
}

/**
 * Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 (trừ khi `patch` nói rõ `page`).
 * Đổi nhóm danh mục thì bỏ danh mục đã chọn; đổi mảng dịch vụ thì bỏ dịch vụ đã chọn (hai ô chọn phụ thuộc nhau).
 */
export function projectListHref(
  current: ProjectListParams,
  patch: Partial<ProjectListParams> = {},
): string {
  const filterChanged = FILTER_KEYS.some((k) => k in patch && patch[k] !== current[k]);
  const next = { ...current, page: filterChanged ? 1 : current.page, ...patch };
  if ("group" in patch && patch.group !== current.group && !("category" in patch)) next.category = "";
  if ("line" in patch && patch.line !== current.line && !("service" in patch)) next.service = "";
  const sp = new URLSearchParams();
  if (next.status) sp.set("tt", next.status === "shown" ? "hien" : "an");
  if (next.featured) sp.set("nb", "1");
  if (next.type) sp.set("loai", next.type);
  if (next.group) sp.set("nhom", next.group);
  if (next.category) sp.set("dm", next.category);
  if (next.line) sp.set("mang", next.line);
  if (next.service) sp.set("dv", next.service);
  if (next.condition) sp.set("tinhtrang", next.condition);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  const qs = sp.toString();
  return qs ? `/admin/projects?${qs}` : "/admin/projects";
}

export interface ProjectListView {
  rows: ProjectWithCategory[];
  total: number;
  page: number;
  pageCount: number;
  /** Đếm sau khi tìm và các lọc khác ngoài trạng thái (số trên pill). */
  counts: { all: number; shown: number; hidden: number };
}

/** Tìm theo tên và đường dẫn (bỏ dấu), lọc, sắp theo thứ tự rồi tên, chia trang. */
export function buildProjectList(
  all: ProjectWithCategory[],
  params: ProjectListParams,
): ProjectListView {
  const term = normalize(params.q);
  const scoped = all.filter((p) => {
    if (term && ![p.title, p.slug].some((s) => normalize(s).includes(term))) return false;
    if (params.featured && !p.isFeatured) return false;
    if (params.type && p.projectTypeId !== params.type) return false;
    const cats = p.categories ?? [];
    if (params.group && !cats.some((c) => c.groupId === params.group)) return false;
    if (params.category && !cats.some((c) => c.id === params.category)) return false;
    if (params.condition && !cats.some((c) => c.condition === params.condition)) return false;
    const services = p.services ?? [];
    if (params.line && !services.some((s) => s.line === params.line)) return false;
    if (params.service && !services.some((s) => s.id === params.service)) return false;
    return true;
  });
  const counts = {
    all: scoped.length,
    shown: scoped.filter((p) => p.isPublished).length,
    hidden: scoped.filter((p) => !p.isPublished).length,
  };
  const matched = scoped
    .filter(
      (p) =>
        !params.status || (params.status === "shown" ? p.isPublished : !p.isPublished),
    )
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
