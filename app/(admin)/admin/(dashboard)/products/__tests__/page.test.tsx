import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
}));
vi.mock("@/modules/auth/server", () => ({ getCurrentUser: async () => ({ role: "admin" }) }));
vi.mock("@/modules/auth/infrastructure/authRepo", () => ({ authRepo: {} }));
vi.mock("@/modules/catalog", () => ({ ProductManagement: () => null }));
vi.mock("@/modules/catalog/presentation/components/ProductsRex", () => ({
  ProductsRex: () => null,
  ProductsRexSkeleton: () => null,
}));
vi.mock("@/modules/catalog/presentation/components/DeletedProductsRex", () => ({
  DeletedProductsRex: () => null,
}));

import { ProductManagement } from "@/modules/catalog";
import { DeletedProductsRex } from "@/modules/catalog/presentation/components/DeletedProductsRex";
import { ProductsRex } from "@/modules/catalog/presentation/components/ProductsRex";
import DeletedProductsPage from "../da-xoa/page";
import ProductsPage from "../page";

const list = () => ProductsPage({ searchParams: Promise.resolve({}) });

describe("/admin/products chọn giao diện theo công tắc (#181)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: danh sách cũ", async () => {
    cookie.value = "old";
    expect((await list()).type).toBe(ProductManagement);
  });

  it("admin_ui=rex: danh sách mới", async () => {
    cookie.value = "rex";
    expect((await list()).props.children.type).toBe(ProductsRex);
  });

  it("admin_ui=old: trang đã xoá về danh sách", async () => {
    cookie.value = "old";
    await expect(DeletedProductsPage()).rejects.toThrow("redirect:/admin/products");
  });

  it("admin_ui=rex: trang đã xoá", async () => {
    cookie.value = "rex";
    expect((await DeletedProductsPage()).type).toBe(DeletedProductsRex);
  });
});
