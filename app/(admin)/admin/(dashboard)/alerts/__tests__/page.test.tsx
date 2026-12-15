import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  redirect: () => {
    throw new Error("NEXT_REDIRECT");
  },
}));
vi.mock("@/modules/auth/infrastructure/authRepo", () => ({ authRepo: {} }));
vi.mock("@/modules/auth/server", () => ({ getCurrentUser: async () => null }));
vi.mock("@/modules/alert-recipients/presentation/actions", () => ({
  getAlertRecipientsAction: async () => ({ data: null, error: "x" }),
}));

import AlertsPage, { metadata } from "../page";

describe("/admin/alerts (chỉ có ở giao diện mới)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: 404, bản cũ không có trang này", async () => {
    cookie.value = "old";
    await expect(AlertsPage()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("mặc định (không cookie): hiện trang, có tiêu đề", async () => {
    const el = await AlertsPage();
    expect(el).toBeTruthy();
    expect(metadata.title).toBe("Ai nhận cảnh báo");
  });
});
