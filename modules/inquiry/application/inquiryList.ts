import type { ContactChannel, Inquiry, InquiryStatus } from "../domain/types";

/** Trang danh sách Yêu cầu tư vấn: mọi trạng thái lọc nằm trên URL. */
export const PAGE_SIZE = 20;
export const LIST_PERIODS = [7, 30, 90, 365] as const;
const STATUSES: InquiryStatus[] = ["new", "contacted", "converted", "closed"];
const CHANNELS: ContactChannel[] = ["form", "zalo", "messenger", "hotline"];

export interface InquiryListParams {
  status: InquiryStatus | null;
  channel: ContactChannel | null;
  /** Số ngày gần nhất; null = mọi thời gian. */
  days: number | null;
  q: string;
  page: number;
  /** Yêu cầu đang mở chi tiết. */
  id: string | null;
}

type RawParams = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) =>
  (Array.isArray(v) ? v[0] : v) ?? "";

export function parseInquiryListParams(raw: RawParams): InquiryListParams {
  const status = one(raw["trang-thai"]);
  const channel = one(raw.kenh);
  const days = Number(one(raw.ngay));
  const page = Number(one(raw.trang));
  const id = one(raw.id).trim();
  return {
    status: (STATUSES as string[]).includes(status)
      ? (status as InquiryStatus)
      : null,
    channel: (CHANNELS as string[]).includes(channel)
      ? (channel as ContactChannel)
      : null,
    days: (LIST_PERIODS as readonly number[]).includes(days) ? days : null,
    q: one(raw.q).trim(),
    page: Number.isInteger(page) && page > 1 ? page : 1,
    id: id || null,
  };
}

/**
 * Link tới danh sách với tham số mới. Đổi bộ lọc thì về trang 1 và đóng chi tiết,
 * trừ khi `patch` nói rõ `page`/`id`. Chỉ ghi tham số khác mặc định.
 */
export function inquiryListHref(
  current: InquiryListParams,
  patch: Partial<InquiryListParams> = {},
): string {
  const filterChanged = (
    ["status", "channel", "days", "q"] as const
  ).some((k) => k in patch && patch[k] !== current[k]);
  const next: InquiryListParams = {
    ...current,
    page: filterChanged ? 1 : current.page,
    id: filterChanged ? null : current.id,
    ...patch,
  };
  const sp = new URLSearchParams();
  if (next.status) sp.set("trang-thai", next.status);
  if (next.channel) sp.set("kenh", next.channel);
  if (next.days) sp.set("ngay", String(next.days));
  if (next.q) sp.set("q", next.q);
  if (next.page > 1) sp.set("trang", String(next.page));
  if (next.id) sp.set("id", next.id);
  const qs = sp.toString();
  return qs ? `/admin/inquiries?${qs}` : "/admin/inquiries";
}

export interface InquiryListView {
  rows: Inquiry[];
  /** Số dòng khớp mọi bộ lọc (trước khi chia trang). */
  total: number;
  page: number;
  pageCount: number;
  /** Đếm theo trạng thái sau khi lọc kênh, kỳ, tìm (để hiện trên pill trạng thái). */
  counts: Record<InquiryStatus | "all", number>;
}

/** Lọc kênh, kỳ, trạng thái rồi chia trang. Mới nhất lên trước. */
export function buildInquiryList(
  all: Inquiry[],
  params: InquiryListParams,
  now: number,
): InquiryListView {
  const since = params.days ? now - params.days * 86_400_000 : null;
  const scoped = all.filter(
    (i) =>
      (!params.channel || i.channel === params.channel) &&
      (since === null || Date.parse(i.createdAt) >= since),
  );
  const counts = { all: scoped.length, new: 0, contacted: 0, converted: 0, closed: 0 };
  for (const i of scoped) counts[i.status] += 1;

  const matched = scoped
    .filter((i) => !params.status || i.status === params.status)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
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

/** Khách quan tâm gì: tên cụ thể (sản phẩm/dịch vụ) nếu có, không thì nhóm. */
export function interestOf(i: Inquiry): string | null {
  const q = i.qualifyData;
  return (
    q.entityName ??
    q.productCategory ??
    q.serviceGroup ??
    q.projectType ??
    i.subType ??
    null
  );
}

/** "5 phút", "3 giờ", "2 ngày" kể từ `iso`. */
export function elapsed(iso: string, now: number): string {
  const minutes = Math.max(0, Math.round((now - Date.parse(iso)) / 60000));
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} giờ`;
  return `${Math.round(hours / 24)} ngày`;
}
