import { type RedirectSource } from "../domain/types";

/** Trang Chuyển hướng (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL; API chia trang 50 dòng. */
export const PAGE_SIZE = 50;
/** `?id=moi`: mở form thêm chuyển hướng. */
export const NEW_ID = "moi";

const SOURCES = ["manual", "auto", "import"] as const;

export type RedirectTab = "list" | "versions";

export interface RedirectListParams {
  source: RedirectSource | null;
  q: string;
  page: number;
  tab: RedirectTab;
  /** Chuyển hướng đang mở, hoặc `NEW_ID` khi thêm mới. */
  id: string | null;
}

type RawParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseRedirectListParams(raw: RawParams): RedirectListParams {
  const source = one(raw.nguon);
  const page = Number(one(raw.trang));
  const id = one(raw.id).trim();
  return {
    source: (SOURCES as readonly string[]).includes(source) ? (source as RedirectSource) : null,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
    tab: one(raw.tab) === "phien-ban" ? "versions" : "list",
    id: id || null,
  };
}

/** Đổi nguồn hoặc tìm thì về trang 1 và đóng chi tiết, trừ khi `patch` nói rõ. Chỉ ghi tham số khác mặc định. */
export function redirectListHref(
  current: RedirectListParams,
  patch: Partial<RedirectListParams> = {},
): string {
  const filterChanged = (["source", "q"] as const).some((k) => k in patch && patch[k] !== current[k]);
  const next: RedirectListParams = {
    ...current,
    page: filterChanged ? 1 : current.page,
    id: filterChanged ? null : current.id,
    ...patch,
  };
  const sp = new URLSearchParams();
  if (next.tab === "versions") sp.set("tab", "phien-ban");
  if (next.source) sp.set("nguon", next.source);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  if (next.id) sp.set("id", next.id);
  const qs = sp.toString();
  return qs ? `/admin/redirects?${qs}` : "/admin/redirects";
}
