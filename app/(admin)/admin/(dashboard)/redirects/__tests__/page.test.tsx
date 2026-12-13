import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/redirect/presentation/components/RedirectManagement", () => ({
  RedirectManagement: () => null,
}));
vi.mock("@/modules/redirect/presentation/components/RedirectsRex", () => ({
  RedirectsRex: () => null,
  RedirectsRexSkeleton: () => null,
}));

import { RedirectManagement } from "@/modules/redirect/presentation/components/RedirectManagement";
import { RedirectsRex } from "@/modules/redirect/presentation/components/RedirectsRex";
import RedirectsPage from "../page";

const page = () => RedirectsPage({ searchParams: Promise.resolve({}) });

describe("/admin/redirects chọn giao diện theo công tắc (#171)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(RedirectManagement);
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(RedirectsRex);
  });
});
