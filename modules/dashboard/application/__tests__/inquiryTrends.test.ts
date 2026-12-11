import { describe, expect, it } from "vitest";

import {
  dailyCounts,
  periodSummary,
  statusFunnel,
  weeklyByChannel,
} from "../inquiryTrends";

// 2026-12-08 12:00 giờ Việt Nam
const NOW = Date.parse("2026-12-08T05:00:00Z");
const row = (
  iso: string,
  status = "new",
  channel: "form" | "zalo" | "messenger" | "hotline" = "form",
) => ({
  createdAt: iso,
  status,
  channel,
});

describe("dailyCounts", () => {
  it("Given 3 yêu cầu trong 2 ngày When đếm 3 ngày Then ngày trống là 0 và ngày cũ nhất đứng trước", () => {
    const rows = [
      row("2026-12-08T01:00:00Z"),
      row("2026-12-08T02:00:00Z"),
      row("2026-12-06T10:00:00Z"),
    ];
    expect(dailyCounts(rows, 3, NOW)).toEqual([
      { date: "2026-12-06", count: 1 },
      { date: "2026-12-07", count: 0 },
      { date: "2026-12-08", count: 2 },
    ]);
  });

  it("Given yêu cầu lúc 18:00 UTC (01:00 hôm sau ở Việt Nam) When đếm Then tính vào ngày Việt Nam", () => {
    expect(dailyCounts([row("2026-12-07T18:00:00Z")], 1, NOW)).toEqual([
      { date: "2026-12-08", count: 1 },
    ]);
  });
});

describe("periodSummary", () => {
  it("Given yêu cầu ở kỳ này và kỳ trước When so sánh Then đếm riêng và tính tỷ lệ chốt", () => {
    const rows = [
      row("2026-12-08T01:00:00Z", "converted"),
      row("2026-12-07T01:00:00Z", "new"),
      row("2026-12-01T01:00:00Z", "closed"),
      row("2026-11-20T01:00:00Z"),
    ];
    const s = periodSummary(rows, 7, NOW);
    expect(s).toEqual({ current: 2, previous: 1, convertedRate: 1 / 2 });
  });

  it("Given không có yêu cầu When tính Then tỷ lệ chốt là null", () => {
    expect(periodSummary([], 30, NOW).convertedRate).toBeNull();
  });
});

describe("weeklyByChannel", () => {
  it("Given yêu cầu nhiều kênh When gom theo tuần Then tuần mới nhất đứng cuối", () => {
    const rows = [
      row("2026-12-08T01:00:00Z", "new", "zalo"),
      row("2026-12-01T01:00:00Z", "new", "form"),
    ];
    const w = weeklyByChannel(rows, 2, NOW);
    expect(w).toHaveLength(2);
    expect(w[1]).toMatchObject({ zalo: 1, form: 0 });
    expect(w[0]).toMatchObject({ form: 1, zalo: 0 });
  });
});

describe("statusFunnel", () => {
  it("đếm yêu cầu trong kỳ theo từng trạng thái, giữ đủ 4 bước kể cả bước 0", () => {
    const rows = [
      row("2026-12-07T03:00:00Z", "new"),
      row("2026-12-06T03:00:00Z", "contacted"),
      row("2026-12-05T03:00:00Z", "converted"),
      row("2026-12-05T04:00:00Z", "converted"),
      row("2026-10-01T03:00:00Z", "closed"), // ngoài kỳ 7 ngày
    ];
    expect(statusFunnel(rows, 7, NOW)).toEqual([
      { status: "new", label: "Mới", count: 1 },
      { status: "contacted", label: "Đã liên hệ", count: 1 },
      { status: "converted", label: "Đã chốt", count: 2 },
      { status: "closed", label: "Đã đóng", count: 0 },
    ]);
  });
});
