import { INQUIRY_STATUSES } from "@/modules/inquiry/domain/constants";
import type { ContactChannel } from "@/modules/inquiry/domain/types";

type Row = { createdAt: string; status: string; channel: ContactChannel };

const DAY = 86_400_000;
const VN_OFFSET = 7 * 3_600_000; // ngày tính theo giờ Việt Nam

const dayStart = (t: number) =>
  Math.floor((t + VN_OFFSET) / DAY) * DAY - VN_OFFSET;
const dayKey = (t: number) =>
  new Date(t + VN_OFFSET).toISOString().slice(0, 10);

/** Số yêu cầu mỗi ngày, `days` ngày gần nhất (kể cả ngày không có yêu cầu), cũ nhất trước. */
export function dailyCounts(rows: Row[], days: number, now: number) {
  const today = dayStart(now);
  const counts = new Map<string, number>();
  for (const r of rows) {
    const k = dayKey(new Date(r.createdAt).getTime());
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  return Array.from({ length: days }, (_, i) => {
    const date = dayKey(today - (days - 1 - i) * DAY);
    return { date, count: counts.get(date) ?? 0 };
  });
}

/** Cửa sổ `days` ngày gần nhất so với `days` ngày liền trước đó. */
export function periodSummary(rows: Row[], days: number, now: number) {
  const end = dayStart(now) + DAY;
  const start = end - days * DAY;
  const prevStart = start - days * DAY;
  const inRange = (r: Row, from: number, to: number) => {
    const t = new Date(r.createdAt).getTime();
    return t >= from && t < to;
  };
  const current = rows.filter((r) => inRange(r, start, end));
  const previous = rows.filter((r) => inRange(r, prevStart, start));
  const converted = current.filter((r) => r.status === "converted").length;
  return {
    current: current.length,
    previous: previous.length,
    convertedRate: current.length ? converted / current.length : null,
  };
}

/** Số yêu cầu mỗi tuần theo kênh, `weeks` tuần gần nhất (tuần 7 ngày kết thúc hôm nay), cũ nhất trước. */
export function weeklyByChannel(rows: Row[], weeks: number, now: number) {
  const end = dayStart(now) + DAY;
  return Array.from({ length: weeks }, (_, i) => {
    const to = end - (weeks - 1 - i) * 7 * DAY;
    const from = to - 7 * DAY;
    const entry = {
      week: dayKey(from).slice(5).split("-").reverse().join("/"),
      form: 0,
      zalo: 0,
      messenger: 0,
      hotline: 0,
    };
    for (const r of rows) {
      const t = new Date(r.createdAt).getTime();
      if (t >= from && t < to) entry[r.channel] += 1;
    }
    return entry;
  });
}

/** Phễu: số yêu cầu tạo trong `days` ngày gần nhất, chia theo trạng thái hiện tại. Đủ 4 bước, theo thứ tự xử lý. */
export function statusFunnel(rows: Row[], days: number, now: number) {
  const end = dayStart(now) + DAY;
  const start = end - days * DAY;
  const counts = new Map<string, number>();
  for (const r of rows) {
    const t = new Date(r.createdAt).getTime();
    if (t >= start && t < end)
      counts.set(r.status, (counts.get(r.status) ?? 0) + 1);
  }
  return INQUIRY_STATUSES.map((s) => ({
    status: s.value,
    label: s.label,
    count: counts.get(s.value) ?? 0,
  }));
}
