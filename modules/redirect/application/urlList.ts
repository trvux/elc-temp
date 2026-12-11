import { URL_STATUS_LABEL, type LedgerUrl, type UrlDecision, type UrlStatus } from "../domain/types";

/** Trang Đường dẫn (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL; API chia trang 50 dòng. */
export const PAGE_SIZE = 50;

export type UrlTab = UrlStatus | "all" | "noindex";
export type UrlAction = UrlDecision | "redirect";

export const STATUSES = Object.keys(URL_STATUS_LABEL) as UrlStatus[];
const TABS = ["all", ...STATUSES, "noindex"] as string[];

export interface UrlListParams {
  status: UrlTab;
  q: string;
  page: number;
  /** Đường dẫn đang mở chi tiết. */
  path: string | null;
}

type RawParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseUrlListParams(raw: RawParams): UrlListParams {
  const tt = one(raw.tt);
  const page = Number(one(raw.trang));
  const path = one(raw.duong).trim();
  return {
    status: TABS.includes(tt) ? (tt as UrlTab) : "all",
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
    path: path || null,
  };
}

/** Đổi bộ lọc hoặc tìm thì về trang 1 và đóng chi tiết, trừ khi `patch` nói rõ. Chỉ ghi tham số khác mặc định. */
export function urlListHref(current: UrlListParams, patch: Partial<UrlListParams> = {}): string {
  const filterChanged = (["status", "q"] as const).some((k) => k in patch && patch[k] !== current[k]);
  const next: UrlListParams = {
    ...current,
    page: filterChanged ? 1 : current.page,
    path: filterChanged ? null : current.path,
    ...patch,
  };
  const sp = new URLSearchParams();
  if (next.status !== "all") sp.set("tt", next.status);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  if (next.path) sp.set("duong", next.path);
  const qs = sp.toString();
  return qs ? `/admin/urls?${qs}` : "/admin/urls";
}

/** Khớp luật của API, để nút không bao giờ dẫn tới lỗi từ chối. */
export function actionsFor(u: LedgerUrl): UrlAction[] {
  const actions: UrlAction[] = [];
  if (u.status === "undecided" || u.status === "gone") actions.push("redirect");
  if ((u.status === "undecided" || u.status === "draft") && !u.keepGone) actions.push("gone");
  if (u.status === "gone" || u.keepGone) actions.push("undo");
  return actions;
}
