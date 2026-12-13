import { normalize } from "@/shared/lib/search-utils";

import type { AdminReview } from "../domain";

/** Trang Đánh giá sản phẩm (khuôn Danh sách): mọi trạng thái lọc nằm trên URL. */
export const PAGE_SIZE = 20;

export type Stars = "low";
export type Visibility = "shown" | "hidden";
const STARS_PARAM: Record<Stars, string> = { low: "thap" };
const VISIBILITY_PARAM: Record<Visibility, string> = { shown: "hien", hidden: "an" };

export interface ReviewListParams {
  q: string;
  /** `low`: 1–2 sao, để soát đánh giá thấp. */
  stars: Stars | null;
  visibility: Visibility | null;
  page: number;
  /** Đánh giá đang mở. */
  id: string | null;
}

type RawParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseReviewListParams(raw: RawParams): ReviewListParams {
  const page = Number(one(raw.trang));
  const id = one(raw.id).trim();
  return {
    q: one(raw.q).trim(),
    stars: (Object.keys(STARS_PARAM) as Stars[]).find((s) => STARS_PARAM[s] === one(raw.sao)) ?? null,
    visibility:
      (Object.keys(VISIBILITY_PARAM) as Visibility[]).find((v) => VISIBILITY_PARAM[v] === one(raw.hien)) ?? null,
    page: Number.isInteger(page) && page > 1 ? page : 1,
    id: id || null,
  };
}

/** Link tới danh sách. Đổi bộ lọc thì về trang 1 và đóng chi tiết, trừ khi `patch` nói rõ. */
export function reviewListHref(current: ReviewListParams, patch: Partial<ReviewListParams> = {}): string {
  const filterChanged = (["q", "stars", "visibility"] as const).some((k) => k in patch && patch[k] !== current[k]);
  const next: ReviewListParams = {
    ...current,
    page: filterChanged ? 1 : current.page,
    id: filterChanged ? null : current.id,
    ...patch,
  };
  const sp = new URLSearchParams();
  if (next.stars) sp.set("sao", STARS_PARAM[next.stars]);
  if (next.visibility) sp.set("hien", VISIBILITY_PARAM[next.visibility]);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  if (next.id) sp.set("id", next.id);
  const qs = sp.toString();
  return qs ? `/admin/reviews?${qs}` : "/admin/reviews";
}

export interface ReviewListView {
  rows: AdminReview[];
  total: number;
  page: number;
  pageCount: number;
  /** Đếm sau khi tìm (số trên chip): tất cả, 1–2 sao, đang ẩn. */
  counts: { all: number; low: number; hidden: number };
}

const isLow = (r: AdminReview) => r.rating <= 2;

/** Tìm (tên khách, sản phẩm; bỏ dấu), lọc sao và hiện/ẩn, mới nhất trước, rồi chia trang. */
export function buildReviewList(all: AdminReview[], params: ReviewListParams): ReviewListView {
  const term = normalize(params.q);
  const scoped = all.filter(
    (r) => !term || [r.reviewerName, r.productName ?? ""].some((s) => normalize(s).includes(term)),
  );
  const counts = { all: scoped.length, low: scoped.filter(isLow).length, hidden: scoped.filter((r) => !r.isPublished).length };
  const matched = scoped
    .filter((r) => (!params.stars || isLow(r)) && (!params.visibility || r.isPublished === (params.visibility === "shown")))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const pageCount = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const page = Math.min(params.page, pageCount);
  return { rows: matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: matched.length, page, pageCount, counts };
}
