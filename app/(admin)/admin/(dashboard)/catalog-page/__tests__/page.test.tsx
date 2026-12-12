import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/catalog/presentation/components/CatalogPageManagement", () => ({
  CatalogPageManagement: () => null,
}));
vi.mock("@/modules/catalog/presentation/components/CatalogPageEditRex", () => ({
  CatalogPageEditRex: () => null,
}));

import { CatalogPageEditRex } from "@/modules/catalog/presentation/components/CatalogPageEditRex";
import { CatalogPageManagement } from "@/modules/catalog/presentation/components/CatalogPageManagement";
import CatalogPagePage from "../page";

describe("/admin/catalog-page chọn giao diện theo công tắc (#203)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ", async () => {
    cookie.value = "old";
    expect((await CatalogPagePage()).type).toBe(CatalogPageManagement);
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await CatalogPagePage()).type).toBe(CatalogPageEditRex);
  });
});
