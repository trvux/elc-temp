import { normalize } from "@/shared/lib/search-utils";

import type { CategoryWithGroup } from "../domain/types";

/** Trang Danh mục (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. */
export const PAGE_SIZE = 20;
/** Giá trị `nhom` cho danh mục chưa thuộc nhóm nào. */
export const NO_GROUP = "none";
const SHOW_PARAM = { featured: "noi-bat", hidden: "an" } as const;

export type CategoryShow = "all" | "featured" | "hidden";

export interface CategoryListParams {
  show: CategoryShow;
  group: string;
  q: string;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseCategoryListParams(raw: RawParams): CategoryListParams {
  const page = Number(one(raw.trang));
  const show = (["featured", "hidden"] as const).find((s) => SHOW_PARAM[s] === one(raw.loc));
  return {
    show: show ?? "all",
    group: one(raw.nhom),
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

/** Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 (trừ khi `patch` nói rõ `page`). */
export function categoryListHref(
  current: CategoryListParams,
  patch: Partial<CategoryListParams> = {},
): string {
  const filterChanged = (["show", "group", "q"] as const).some(
    (k) => k in patch && patch[k] !== current[k],
  );
  const next = { ...current, page: filterChanged ? 1 : current.page, ...patch };
  const sp = new URLSearchParams();
  if (next.show !== "all") sp.set("loc", SHOW_PARAM[next.show]);
  if (next.group) sp.set("nhom", next.group);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  const qs = sp.toString();
  return qs ? `/admin/categories?${qs}` : "/admin/categories";
}

export interface CategoryListView {
  rows: CategoryWithGroup[];
  total: number;
  page: number;
  pageCount: number;
  /** Đếm sau khi tìm và lọc nhóm (số trên pill). */
  counts: Record<CategoryShow, number>;
}

const matches: Record<CategoryShow, (c: CategoryWithGroup) => boolean> = {
  all: () => true,
  featured: (c) => c.isFeatured,
  hidden: (c) => c.isHidden,
};

/** Xếp theo nhóm (chưa có nhóm đứng cuối), rồi thứ tự, rồi tên. */
function compare(a: CategoryWithGroup, b: CategoryWithGroup) {
  return (
    Number(!a.group) - Number(!b.group) ||
    (a.group?.orderIndex ?? 0) - (b.group?.orderIndex ?? 0) ||
    (a.group?.name ?? "").localeCompare(b.group?.name ?? "", "vi") ||
    a.orderIndex - b.orderIndex ||
    a.name.localeCompare(b.name, "vi")
  );
}

export function buildCategoryList(
  all: CategoryWithGroup[],
  params: CategoryListParams,
): CategoryListView {
  const term = normalize(params.q);
  const scoped = all.filter(
    (c) =>
      (!params.group || (c.groupId ?? NO_GROUP) === params.group) &&
      (!term || [c.name, c.slug].some((s) => normalize(s).includes(term))),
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
