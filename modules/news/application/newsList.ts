import { normalize } from "@/shared/lib/search-utils";

import type { News } from "../domain/types";

/** Trang Tin tức (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. Dữ liệu ít nên tải hết rồi lọc ở server Next. */
export const PAGE_SIZE = 20;

export interface NewsListParams {
  /** `shown`: chỉ bài đang hiển thị; `hidden`: chỉ bài đang ẩn. */
  status: "shown" | "hidden" | null;
  q: string;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseNewsListParams(raw: RawParams): NewsListParams {
  const page = Number(one(raw.trang));
  return {
    status: one(raw.tt) === "hien" ? "shown" : one(raw.tt) === "an" ? "hidden" : null,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

const FILTER_KEYS = ["status", "q"] as const;

export function hasNewsFilter(p: NewsListParams): boolean {
  return FILTER_KEYS.some((k) => !!p[k]);
}

/** Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 (trừ khi `patch` nói rõ `page`). */
export function newsListHref(
  current: NewsListParams,
  patch: Partial<NewsListParams> = {},
): string {
  const filterChanged = FILTER_KEYS.some((k) => k in patch && patch[k] !== current[k]);
  const next = { ...current, page: filterChanged ? 1 : current.page, ...patch };
  const sp = new URLSearchParams();
  if (next.status) sp.set("tt", next.status === "shown" ? "hien" : "an");
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  const qs = sp.toString();
  return qs ? `/admin/news?${qs}` : "/admin/news";
}

/** Tìm theo tiêu đề và đường dẫn (bỏ dấu), lọc trạng thái, xếp theo thứ tự rồi bài mới trước, chia trang. */
export function buildNewsList(all: News[], params: NewsListParams) {
  const term = normalize(params.q);
  const scoped = all.filter((n) => !term || [n.title, n.slug].some((x) => normalize(x).includes(term)));
  const matched = scoped
    .filter((n) => !params.status || n.isPublished === (params.status === "shown"))
    .sort((a, b) => a.orderIndex - b.orderIndex || b.createdAt.localeCompare(a.createdAt));
  const pageCount = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const page = Math.min(params.page, pageCount);
  return {
    rows: matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: matched.length,
    page,
    pageCount,
    /** Đếm sau khi tìm, chưa tính lọc trạng thái (số trên pill). */
    counts: {
      all: scoped.length,
      shown: scoped.filter((n) => n.isPublished).length,
      hidden: scoped.filter((n) => !n.isPublished).length,
    },
  };
}
