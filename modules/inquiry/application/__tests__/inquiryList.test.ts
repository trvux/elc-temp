import { describe, expect, it } from "vitest";

import type { Inquiry } from "../../domain/types";
import {
  buildInquiryList,
  elapsed,
  inquiryListHref,
  interestOf,
  PAGE_SIZE,
  parseInquiryListParams,
} from "../inquiryList";

const NOW = Date.parse("2026-12-08T05:00:00Z");
const DAY = 86_400_000;

function inquiry(over: Partial<Inquiry> = {}): Inquiry {
  return {
    id: "x",
    name: "A",
    phone: "0900",
    email: null,
    message: null,
    productId: null,
    projectId: null,
    serviceId: null,
    leadType: "general",
    subType: null,
    qualifyData: {},
    interestHistory: [],
    attachments: [],
    channel: "form",
    gclid: null,
    utmSource: null,
    utmMedium: null,
    utmCampaign: null,
    utmTerm: null,
    utmContent: null,
    gaClientId: null,
    status: "new",
    internalNote: null,
    conversionValue: null,
    adsConversionSyncedAt: null,
    createdAt: new Date(NOW - DAY).toISOString(),
    updatedAt: new Date(NOW).toISOString(),
    ...over,
  };
}

describe("parseInquiryListParams", () => {
  it("đọc tham số hợp lệ", () => {
    expect(
      parseInquiryListParams({
        "trang-thai": "contacted",
        kenh: "zalo",
        ngay: "30",
        q: "  Lan ",
        trang: "3",
        id: "abc",
      }),
    ).toEqual({ status: "contacted", channel: "zalo", days: 30, q: "Lan", page: 3, id: "abc" });
  });

  it("bỏ qua giá trị lạ, về mặc định", () => {
    expect(
      parseInquiryListParams({ "trang-thai": "x", kenh: "fax", ngay: "12", trang: "-1" }),
    ).toEqual({ status: null, channel: null, days: null, q: "", page: 1, id: null });
  });
});

describe("inquiryListHref", () => {
  const base = parseInquiryListParams({ "trang-thai": "new", trang: "2", id: "a" });

  it("đổi bộ lọc thì về trang 1 và đóng chi tiết", () => {
    expect(inquiryListHref(base, { channel: "zalo" })).toBe(
      "/admin/inquiries?trang-thai=new&kenh=zalo",
    );
  });

  it("mở chi tiết giữ trang và bộ lọc", () => {
    expect(inquiryListHref(base, { id: "b" })).toBe(
      "/admin/inquiries?trang-thai=new&trang=2&id=b",
    );
  });

  it("không tham số thì là đường dẫn gốc", () => {
    expect(inquiryListHref(base, { status: null, id: null })).toBe("/admin/inquiries");
  });

  it("mã hoá từ khoá tìm", () => {
    expect(inquiryListHref(parseInquiryListParams({}), { q: "Lan Anh" })).toBe(
      "/admin/inquiries?q=Lan+Anh",
    );
  });
});

describe("buildInquiryList", () => {
  const rows = [
    inquiry({ id: "1", channel: "zalo", status: "new", createdAt: new Date(NOW - 2 * DAY).toISOString() }),
    inquiry({ id: "2", channel: "form", status: "contacted", createdAt: new Date(NOW - 1 * DAY).toISOString() }),
    inquiry({ id: "3", channel: "zalo", status: "closed", createdAt: new Date(NOW - 40 * DAY).toISOString() }),
  ];

  it("đếm theo trạng thái sau khi lọc kênh và kỳ, mới nhất lên trước", () => {
    const view = buildInquiryList(rows, parseInquiryListParams({ kenh: "zalo", ngay: "30" }), NOW);
    expect(view.counts).toEqual({ all: 1, new: 1, contacted: 0, converted: 0, closed: 0 });
    expect(view.rows.map((r) => r.id)).toEqual(["1"]);
  });

  it("lọc trạng thái nhưng số đếm vẫn tính mọi trạng thái", () => {
    const view = buildInquiryList(rows, parseInquiryListParams({ "trang-thai": "closed" }), NOW);
    expect(view.rows.map((r) => r.id)).toEqual(["3"]);
    expect(view.counts.all).toBe(3);
  });

  it("chia trang và kẹp trang vượt quá về trang cuối", () => {
    const many = Array.from({ length: PAGE_SIZE + 5 }, (_, n) =>
      inquiry({ id: String(n), createdAt: new Date(NOW - n * 60_000).toISOString() }),
    );
    const view = buildInquiryList(many, parseInquiryListParams({ trang: "9" }), NOW);
    expect(view).toMatchObject({ page: 2, pageCount: 2, total: PAGE_SIZE + 5 });
    expect(view.rows).toHaveLength(5);
  });

  it("không có dữ liệu vẫn có một trang", () => {
    expect(buildInquiryList([], parseInquiryListParams({}), NOW)).toMatchObject({
      rows: [],
      page: 1,
      pageCount: 1,
    });
  });
});

describe("interestOf / elapsed", () => {
  it("ưu tiên tên cụ thể rồi tới nhóm", () => {
    expect(interestOf(inquiry({ qualifyData: { productCategory: "Máy lạnh", entityName: "Daikin FTKF25" } }))).toBe("Daikin FTKF25");
    expect(interestOf(inquiry({ subType: "may-lanh" }))).toBe("may-lanh");
    expect(interestOf(inquiry())).toBeNull();
  });

  it("ghi thời gian đã qua", () => {
    expect(elapsed(new Date(NOW - 5 * 60_000).toISOString(), NOW)).toBe("5 phút");
    expect(elapsed(new Date(NOW - 3 * 3_600_000).toISOString(), NOW)).toBe("3 giờ");
    expect(elapsed(new Date(NOW - 2 * DAY).toISOString(), NOW)).toBe("2 ngày");
  });
});
