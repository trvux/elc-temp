import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/dashboard/presentation/components/DashboardOverview", () => ({
  DashboardOverview: () => null,
}));
vi.mock("@/modules/dashboard/presentation/components/DashboardRex", () => ({
  DashboardRex: () => null,
}));

import { DashboardOverview } from "@/modules/dashboard/presentation/components/DashboardOverview";
import { DashboardRex } from "@/modules/dashboard/presentation/components/DashboardRex";
import AdminDashboardPage from "../page";

const render = () => AdminDashboardPage({ searchParams: Promise.resolve({}) });

describe("/admin chọn dashboard theo công tắc giao diện (#177)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: dashboard cũ", async () => {
    cookie.value = "old";
    expect((await render()).type).toBe(DashboardOverview);
  });

  it("admin_ui=rex: dashboard mới", async () => {
    cookie.value = "rex";
    expect((await render()).type).toBe(DashboardRex);
  });
});
