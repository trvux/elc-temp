import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams("email=khach@example.com"),
}));
vi.mock("next/script", () => ({ default: () => null }));
vi.mock("../../hooks/useGoogleLogin", () => ({
  useGoogleLogin: () => ({ ready: true, isPending: false, configError: null, result: null, signIn: vi.fn() }),
}));
vi.mock("../../hooks/useMagicLink", () => ({
  useRequestMagicLink: () => ({ isPending: false, mutate: vi.fn() }),
  useVerifyMagicLinkCode: () => ({ isPending: false, mutate: vi.fn() }),
}));

import { LoginFormRex } from "../LoginFormRex";
import { VerifyCodeFormRex } from "../VerifyCodeFormRex";

describe("Đăng nhập giao diện mới", () => {
  const h = renderToStaticMarkup(<LoginFormRex />);
  it("có đúng một h1, nút Google, ô email, nút gửi", () => {
    expect(h.match(/<h1/g)).toHaveLength(1);
    expect(h).toContain("Tiếp tục với Google");
    expect(h).toContain('type="email"');
    expect(h).toContain("Tiếp tục với email");
  });
  it("khối Pane có tên, không lộ class của bản cũ", () => {
    expect(h).toContain("aria-labelledby");
    expect(h).not.toContain("type-headline");
    expect(h).not.toContain("type-legal");
    expect(h).not.toContain("—");
  });
});

describe("Xác thực mã giao diện mới", () => {
  const h = renderToStaticMarkup(<VerifyCodeFormRex />);
  it("hiện email, một h1, nút xác thực, gửi lại, dùng email khác", () => {
    expect(h.match(/<h1/g)).toHaveLength(1);
    expect(h).toContain("khach@example.com");
    expect(h).toContain("Xác thực email");
    expect(h).toContain("Gửi lại mã");
    expect(h).toContain("Dùng email khác");
    expect(h).not.toContain("type-headline");
    expect(h).not.toContain("type-title");
  });
});
