import { normalize } from "@/shared/lib/search-utils";

import type { AdminUser } from "../domain/types";

/** Trang Quản lý người dùng (khuôn Danh sách): mọi trạng thái lọc nằm trên URL. */
export const PAGE_SIZE = 20;

export type UserFilter = "admin" | "user" | "member" | "locked";
const FILTER_PARAM: Record<UserFilter, string> = {
  admin: "quan-tri",
  user: "nhan-vien",
  member: "thanh-vien",
  locked: "khoa",
};

export interface UserListParams {
  q: string;
  filter: UserFilter | null;
  page: number;
  /** Tài khoản đang mở. */
  id: string | null;
}

type RawParams = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseUserListParams(raw: RawParams): UserListParams {
  const page = Number(one(raw.trang));
  const id = one(raw.id).trim();
  return {
    q: one(raw.q).trim(),
    filter: (Object.keys(FILTER_PARAM) as UserFilter[]).find((f) => FILTER_PARAM[f] === one(raw.loc)) ?? null,
    page: Number.isInteger(page) && page > 1 ? page : 1,
    id: id || null,
  };
}

/** Link tới danh sách. Đổi bộ lọc thì về trang 1 và đóng chi tiết, trừ khi `patch` nói rõ. */
export function userListHref(current: UserListParams, patch: Partial<UserListParams> = {}): string {
  const filterChanged = (["q", "filter"] as const).some((k) => k in patch && patch[k] !== current[k]);
  const next: UserListParams = {
    ...current,
    page: filterChanged ? 1 : current.page,
    id: filterChanged ? null : current.id,
    ...patch,
  };
  const sp = new URLSearchParams();
  if (next.filter) sp.set("loc", FILTER_PARAM[next.filter]);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  if (next.id) sp.set("id", next.id);
  const qs = sp.toString();
  return qs ? `/admin/users?${qs}` : "/admin/users";
}

export interface UserListView {
  rows: AdminUser[];
  total: number;
  page: number;
  pageCount: number;
  /** Đếm sau khi tìm (số trên chip). `admin` gồm cả super_admin. */
  counts: Record<UserFilter | "all", number>;
}

const RANK: Record<string, number> = { super_admin: 0, admin: 1, user: 2, member: 3 };
const group = (u: AdminUser): "admin" | "user" | "member" =>
  u.role === "super_admin" || u.role === "admin" ? "admin" : u.role === "user" ? "user" : "member";
const nameOf = (u: AdminUser) => u.name || u.username || u.email;

/** Tìm (tên, email; bỏ dấu), lọc, rồi xếp người có quyền cao lên trước, cùng bậc theo tên. */
export function buildUserList(all: AdminUser[], params: UserListParams): UserListView {
  const term = normalize(params.q);
  const scoped = all.filter((u) => !term || [u.name, u.username, u.email].some((s) => normalize(s ?? "").includes(term)));
  const counts = { all: scoped.length, admin: 0, user: 0, member: 0, locked: 0 };
  for (const u of scoped) {
    counts[group(u)] += 1;
    if (u.status === "disabled") counts.locked += 1;
  }
  const matched = scoped
    .filter((u) => !params.filter || (params.filter === "locked" ? u.status === "disabled" : group(u) === params.filter))
    .sort((a, b) => (RANK[a.role] ?? 9) - (RANK[b.role] ?? 9) || nameOf(a).localeCompare(nameOf(b), "vi"));
  const pageCount = Math.max(1, Math.ceil(matched.length / PAGE_SIZE));
  const page = Math.min(params.page, pageCount);
  return { rows: matched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: matched.length, page, pageCount, counts };
}
