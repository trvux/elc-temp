import { normalize } from "@/shared/lib/search-utils";

import { CONTACT_TYPES, type ContactType } from "../domain/constants";
import type { Contact } from "../domain/types";

/** Trang Kênh liên hệ (khuôn Danh sách CRUD): mọi trạng thái lọc nằm trên URL. */
export const PAGE_SIZE = 20;
/** `?id=moi`: mở form thêm kênh mới. */
export const NEW_ID = "moi";

export type Visibility = "shown" | "hidden";
const VISIBILITY_PARAM: Record<Visibility, string> = { shown: "hien", hidden: "an" };
const TYPES = CONTACT_TYPES.map((t) => t.value) as string[];

export interface ContactListParams {
  visibility: Visibility | null;
  type: ContactType | null;
  q: string;
  page: number;
  /** Kênh đang mở, hoặc `NEW_ID` khi thêm mới. */
  id: string | null;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function typeLabel(type: string): string {
  return CONTACT_TYPES.find((t) => t.value === type)?.label ?? type;
}

export function parseContactListParams(raw: RawParams): ContactListParams {
  const vis = one(raw.hien);
  const type = one(raw.loai);
  const page = Number(one(raw.trang));
  const id = one(raw.id).trim();
  return {
    visibility:
      (Object.keys(VISIBILITY_PARAM) as Visibility[]).find((v) => VISIBILITY_PARAM[v] === vis) ??
      null,
    type: TYPES.includes(type) ? (type as ContactType) : null,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
    id: id || null,
  };
}

/**
 * Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 và đóng chi tiết,
 * trừ khi `patch` nói rõ `page`/`id`. Chỉ ghi tham số khác mặc định.
 */
export function contactListHref(
  current: ContactListParams,
  patch: Partial<ContactListParams> = {},
): string {
  const filterChanged = (["visibility", "type", "q"] as const).some(
    (k) => k in patch && patch[k] !== current[k],
  );
  const next: ContactListParams = {
    ...current,
    page: filterChanged ? 1 : current.page,
    id: filterChanged ? null : current.id,
    ...patch,
  };
  const sp = new URLSearchParams();
  if (next.visibility) sp.set("hien", VISIBILITY_PARAM[next.visibility]);
  if (next.type) sp.set("loai", next.type);
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  if (next.id) sp.set("id", next.id);
  const qs = sp.toString();
  return qs ? `/admin/contacts?${qs}` : "/admin/contacts";
}

export interface ContactListView {
  rows: Contact[];
  total: number;
  page: number;
  pageCount: number;
  /** Đếm hiện/ẩn sau khi lọc loại và tìm (số trên pill). */
  counts: Record<Visibility | "all", number>;
}

/** Lọc loại, tìm (nhãn, giá trị, tên loại; bỏ dấu), hiện/ẩn rồi chia trang. Sắp theo thứ tự hiển thị. */
export function buildContactList(all: Contact[], params: ContactListParams): ContactListView {
  const term = normalize(params.q);
  const scoped = all.filter(
    (c) =>
      (!params.type || c.type === params.type) &&
      (!term ||
        [c.label ?? "", c.value, typeLabel(c.type), c.type].some((s) =>
          normalize(s).includes(term),
        )),
  );
  const counts = { all: scoped.length, shown: 0, hidden: 0 };
  for (const c of scoped) counts[c.isActive ? "shown" : "hidden"] += 1;

  const matched = scoped
    .filter(
      (c) =>
        !params.visibility || c.isActive === (params.visibility === "shown"),
    )
    .sort(
      (a, b) =>
        a.orderIndex - b.orderIndex || typeLabel(a.type).localeCompare(typeLabel(b.type), "vi"),
    );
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
