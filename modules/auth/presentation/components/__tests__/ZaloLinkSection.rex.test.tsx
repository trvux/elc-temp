import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("../../zaloActions", () => ({
  checkZaloLinkAction: vi.fn(),
  cancelZaloLinkCodeAction: vi.fn(),
  createZaloLinkCodeAction: vi.fn(),
  getZaloLinkStatusAction: vi.fn(),
  unlinkZaloAction: vi.fn(),
}));

import type { ZaloLinkStatus, ZaloResult } from "../../../domain/zalo";
import ZaloLinkSection from "../ZaloLinkSection";

const ok = (s: ZaloLinkStatus): ZaloResult<ZaloLinkStatus> => ({ data: s, error: null, status: 200 });
const html = (props: Partial<React.ComponentProps<typeof ZaloLinkSection>> & { initialStatus: ZaloResult<ZaloLinkStatus> }) =>
  renderToStaticMarkup(<ZaloLinkSection role="admin" {...props} />);

describe("ZaloLinkSection giao diện mới (rex)", () => {
  it("chưa gắn: Pane có tiêu đề, nút Lấy mã, không dùng class của bản cũ", () => {
    const h = html({ rex: true, initialStatus: ok({ linked: false, displayName: "" }) });
    expect(h).toContain("Nhận thông báo Zalo");
    expect(h).toContain("Lấy mã liên kết");
    expect(h).toContain("nhận tin khách mới và cảnh báo hệ thống");
    expect(h).not.toContain("type-body");
    expect(h).not.toContain("type-heading");
  });
  it("đã gắn: hiện tên Zalo và nút Huỷ", () => {
    const h = html({ rex: true, initialStatus: ok({ linked: true, displayName: "Vũ" }) });
    expect(h).toContain("Đã gắn với Zalo: Vũ");
    expect(h).toContain("Huỷ nhận thông báo");
  });
  it("lỗi 503: báo lỗi, không có nút lấy mã", () => {
    const h = html({ rex: true, initialStatus: { data: null, error: "Chưa cấu hình Zalo trên máy chủ.", status: 503 } });
    expect(h).toContain("Chưa cấu hình Zalo");
    expect(h).not.toContain("Lấy mã liên kết");
  });
  it("bản cũ (mặc định) vẫn dùng class cũ", () => {
    const h = html({ initialStatus: ok({ linked: false, displayName: "" }) });
    expect(h).toContain("type-body");
  });
  it("vai member không thấy gì", () => {
    expect(html({ role: "member", rex: true, initialStatus: ok({ linked: false, displayName: "" }) })).toBe("");
  });
});
