import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { AuthShellRex } from "../auth-shell";
import { MagicLinkStatusRex } from "../magic-link-status";

describe("khung đăng nhập mới (rex/form)", () => {
  const h = renderToStaticMarkup(<AuthShellRex><p>nội dung</p></AuthShellRex>);
  it("có header về trang chủ, main, footer", () => {
    expect(h).toContain("<header");
    expect(h.match(/<main/g)).toHaveLength(1);
    expect(h).toContain("<footer");
    expect(h).toContain('href="/"');
    expect(h).toContain("nội dung");
  });
  it("không cuộn ngang, không màu thẳng", () => {
    expect(h).toContain("min-w-0");
    expect(h).not.toMatch(/#[0-9a-fA-F]{3,6}/);
  });
});

describe("magic-link giao diện mới", () => {
  it("đang đăng nhập: vùng status, h1", () => {
    const s = renderToStaticMarkup(<MagicLinkStatusRex state="loading" />);
    expect(s).toContain("Đang đăng nhập");
    expect(s).toContain('role="status"');
    expect(s.match(/<h1/g)).toHaveLength(1);
  });
  it("liên kết hỏng: báo và có đường về đăng nhập", () => {
    const s = renderToStaticMarkup(<MagicLinkStatusRex state="invalid" />);
    expect(s).toContain("Liên kết không hợp lệ");
    expect(s).toContain('href="/login"');
  });
  it("thất bại: hiện lý do và role alert", () => {
    const s = renderToStaticMarkup(<MagicLinkStatusRex state="error" message="Mã hết hạn" />);
    expect(s).toContain("Mã hết hạn");
    expect(s).toContain('role="alert"');
    expect(s).toContain('href="/login"');
  });
});
