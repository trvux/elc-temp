import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
const me = vi.hoisted(() => ({ email: "huynhdong1115@gmail.com" as string | null }));
vi.mock("@/modules/auth/server", () => ({ getCurrentUser: async () => (me.email ? { email: me.email } : null) }));
vi.mock("@/modules/auth/infrastructure/authRepo", () => ({ authRepo: {} }));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
    set: (n: string, v: string) => void jar.set(n, v),
    delete: (n: string) => void jar.delete(n),
  }),
}));

import { setAdminUiAction, togglePublicUiAction } from "../ui-actions";

beforeEach(() => {
  jar.clear();
  me.email = "huynhdong1115@gmail.com";
});

describe("công tắc giao diện: admin và public tách riêng", () => {
  it("bật admin chỉ đặt admin_ui, không đặt public_ui", async () => {
    await setAdminUiAction(true);
    expect(jar.get("admin_ui")).toBe("rex");
    expect(jar.has("public_ui")).toBe(false);
  });
  it("công tắc public: bản mới là mặc định; bấm thì đặt public_ui=old, bấm lại thì xoá, không đụng admin_ui", async () => {
    await setAdminUiAction(true);
    await togglePublicUiAction();
    expect(jar.get("public_ui")).toBe("old");
    expect(jar.get("admin_ui")).toBe("rex");
    await togglePublicUiAction();
    expect(jar.has("public_ui")).toBe(false);
    expect(jar.get("admin_ui")).toBe("rex");
  });
  it("về giao diện cũ của admin đặt admin_ui=old, không đổi public", async () => {
    await setAdminUiAction(false);
    expect(jar.get("admin_ui")).toBe("old");
    expect(jar.has("public_ui")).toBe(false);
  });

  it("tài khoản khác (hoặc chưa đăng nhập) gọi toggle public: không đặt cookie", async () => {
    me.email = "nguoi.khac@example.com";
    await togglePublicUiAction();
    expect(jar.has("public_ui")).toBe(false);
    me.email = null;
    await togglePublicUiAction();
    expect(jar.has("public_ui")).toBe(false);
  });
});
