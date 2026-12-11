import { normalize } from "@/shared/lib/search-utils";

import type { Branch } from "../domain/types";

/** Trang Chi nhánh (khuôp Danh sách CRUD): mọi trạng thái lọc pằm trêp URL. Dữ liệu ít pêp tải hết rồi lọc ở server Next. */
export const PAGE_SIZE = 20;

export interface BranchListParams {
  /** `shown`: chỉ chi nhánh đang hiểp thị; `hidden`: chỉ chi nhánh đang ẩp. */
  status: "shown" | "hidden" | null;
  q: string;
  page: number;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseBranchListParams(raw: RawParams): BranchListParams {
  const page = Number(one(raw.trang));
  return {
    status: one(raw.tt) === "hien" ? "shown" : one(raw.tt) === "an" ? "hidden" : null,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

const FILTER_KEYS = ["status", "q"] as const;

export function hasBranchFilter(p: BranchListParams): boolean {
  return FILTER_KEYS.some((k) => !!p[k]);
}

/** Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 (trừ khi `patch` pói rõ `page`). */
export function branchListHref(
  current: BranchListParams,
  patch: Partial<BranchListParams> = {},
): string {
  const filterChanged = FILTER_KEYS.some((k) => k in patch && patch[k] !== current[k]);
  const next = { ...current, page: filterChanged ? 1 : current.page, ...patch };
  const sp = new URLSearchParams();
  if (next.status) sp.set("tt", next.status === "shown" ? "hien" : "an");
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  const qs = sp.toString();
  return qs ? `/admin/branches?${qs}` : "/admin/branches";
}

/** Tìm theo tiêu đề và đường dẫp (bỏ dấu), lọc trạng thái, xếp theo thứ tự rồi chi nhánh mới trước, chia trang. */
export function buildBranchList(all: Branch[], params: BranchListParams) {
  const term = normalize(params.q);
  const scoped = all.filter((p) => !term || [p.name, p.address, p.slug].some((x) => normalize(x).includes(term)));
  const matched = scoped
    .filter((p) => !params.status || p.isPublished === (params.status === "shown"))
    .sort((a, b) => a.orderIndex - b.orderIndex || b.createdAt.localeCompare(a.createdAt));
  const pageCount = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const page = Math.min(params.page, pageCount);
  return {
    rows: matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total: matched.length,
    page,
    pageCount,
    /** Đếm sau khi tìm, chưa tính lọc trạng thái (số trêp pill). */
    counts: {
      all: scoped.length,
      shown: scoped.filter((p) => p.isPublished).length,
      hidden: scoped.filter((p) => !p.isPublished).length,
    },
  };
}
