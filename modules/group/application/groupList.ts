import { normalize } from "@/shared/lib/search-utils";

import type { Group } from "../domain/types";

/** Trang Nhóm danh mục (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. */
export const PAGE_SIZE = 20;
const SHOW_PARAM = { featured: "noi-bat", hidden: "an" } as const;

export type GroupShow = "all" | "featured" | "hidden";

export interface GroupListParams {
  show: GroupShow;
  q: string;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseGroupListParams(raw: RawParams): GroupListParams {
  const page = Number(one(raw.trang));
  const show = (["featured", "hidden"] as const).find((s) => SHOW_PARAM[s] === one(raw.loc));
  return {
    show: show ?? "all",
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 (trừ khi `patch` nói rõ `page`). */
export function groupListHref(
  current: GroupListParams,
  patch: Partial<GroupListParams> = {},
): string {
  const filterChanged = (["show", "q"] as const).some(
    (k) => k in patch && patch[k] !== current[k],
  );
  const next = { ...current, page: filterChanged ? 1 : current.page, ...patch };
  const sp = new URLSearchParams();
  if (next.show !== "all") sp.set("loc", SHOW_PARAM[next.show]);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  const qs = sp.toString();
  return qs ? `/admin/group-categories?${qs}` : "/admin/group-categories";
}

export interface GroupListView {
  rows: Group[];
  total: number;
  page: number;
  pageCount: number;
  /** Đếm sau khi tìm (số trên pill). */
  counts: Record<GroupShow, number>;
}

const matches: Record<GroupShow, (c: Group) => boolean> = {
  all: () => true,
  featured: (c) => c.isFeatured,
  hidden: (c) => c.isHidden,
};

/** Xếp theo thứ tự, rồi tên. */
function compare(a: Group, b: Group) {
  return a.orderIndex - b.orderIndex || a.name.localeCompare(b.name, "vi");
}

export function buildGroupList(
  all: Group[],
  params: GroupListParams,
): GroupListView {
  const term = normalize(params.q);
  const scoped = all.filter(
    (c) => !term || [c.name, c.slug].some((s) => normalize(s).includes(term)),
  );
  const counts = {
    all: scoped.length,
    featured: scoped.filter(matches.featured).length,
    hidden: scoped.filter(matches.hidden).length,
  };
  const matched = scoped.filter(matches[params.show]).sort(compare);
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
