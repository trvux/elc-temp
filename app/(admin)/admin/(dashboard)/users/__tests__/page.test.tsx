import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ cookie: undefined as string | undefined, user: null as null | { id: string; role: string } }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (state.cookie ? { value: state.cookie } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("@/modules/auth/server", () => ({ getCurrentUser: async () => state.user }));
vi.mock("@/modules/auth/infrastructure/authRepo", () => ({ authRepo: {} }));
vi.mock("@/modules/admin-users", () => ({ UsersManagement: () => null }));
vi.mock("@/modules/admin-users/presentation/components/UsersRex", () => ({
  UsersRex: () => null,
  UsersRexSkeleton: () => null,
}));

import { UsersManagement } from "@/modules/admin-users";
import { UsersRex } from "@/modules/admin-users/presentation/components/UsersRex";
import UsersPage from "../page";

const page = () => UsersPage({ searchParams: Promise.resolve({}) });

describe("/admin/users: quyền và công tắc giao diện (#171, #236)", () => {
  beforeEach(() => {
    state.cookie = undefined;
    state.user = { id: "u1", role: "admin" };
  });

  it("chưa đăng nhập: về /login", async () => {
    state.user = null;
    await expect(page()).rejects.toThrow("REDIRECT /login");
  });

  it("vai user: về /admin, dù bật giao diện mới", async () => {
    state.user = { id: "u1", role: "user" };
    state.cookie = "rex";
    await expect(page()).rejects.toThrow("REDIRECT /admin");
  });

  it("admin_ui=old: trang cũ", async () => {
    state.cookie = "old";
    expect((await page()).type).toBe(UsersManagement);
  });

  it("admin_ui=rex: trang mới, biết ai là mình", async () => {
    state.cookie = "rex";
    const el = (await page()).props.children;
    expect(el.type).toBe(UsersRex);
    expect(el.props.currentUserId).toBe("u1");
  });
});
