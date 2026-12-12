import { beforeEach, describe, expect, it, vi } from "vitest";

const jar = vi.hoisted(() => new Map<string, string>());
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (n: string) => (jar.has(n) ? { value: jar.get(n) } : undefined),
    set: (n: string, v: string) => void jar.set(n, v),
    delete: (n: string) => void jar.delete(n),
  }),
}));

import { setAdminUiAction, togglePublicUiAction } from "../ui-actions";

beforeEach(() => jar.clear());

describe("công tắc giao diện: admin và public tách riêng", () => {
  it("bật admin chỉ đặt admin_ui, không đặt public_ui", async () => {
    await setAdminUiAction(true);
    expect(jar.get("admin_ui")).toBe("rex");
    expect(jar.has("public_ui")).toBe(false);
  });
  it("bật public chỉ đặt public_ui, tắt thì xoá, không đụng admin_ui", async () => {
    await setAdminUiAction(true);
    await togglePublicUiAction();
    expect(jar.get("public_ui")).toBe("rex");
    expect(jar.get("admin_ui")).toBe("rex");
    await togglePublicUiAction();
    expect(jar.has("public_ui")).toBe(false);
    expect(jar.get("admin_ui")).toBe("rex");
  });
  it("về giao diện cũ của admin không tắt public", async () => {
    await togglePublicUiAction();
    await setAdminUiAction(false);
    expect(jar.has("admin_ui")).toBe(false);
    expect(jar.get("public_ui")).toBe("rex");
  });
});
