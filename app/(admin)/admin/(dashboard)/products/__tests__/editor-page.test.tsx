import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`redirect:${url}`);
  },
  notFound: () => {
    throw new Error("notFound");
  },
}));
vi.mock("@/modules/auth/server", () => ({ getCurrentUser: async () => ({ role: "admin" }) }));
vi.mock("@/modules/auth/infrastructure/authRepo", () => ({ authRepo: {} }));
vi.mock("@/modules/catalog", () => ({
  ProductForm: () => null,
  getProductByIdAction: async () => ({ data: { id: "p1" }, error: null }),
}));
vi.mock("@/modules/catalog/presentation/components/ProductEditRex", () => ({
  ProductEditRex: () => null,
  productEditTitle: async () => "Sửa",
}));
vi.mock("@/modules/catalog/presentation/components/ProductCreateRex", () => ({
  ProductCreateRex: () => null,
}));

import { ProductForm } from "@/modules/catalog";
import { ProductCreateRex } from "@/modules/catalog/presentation/components/ProductCreateRex";
import { ProductEditRex } from "@/modules/catalog/presentation/components/ProductEditRex";
import EditProductPage from "../[id]/page";
import NewProductPage from "../new/page";

const edit = () => EditProductPage({ params: Promise.resolve({ id: "p1" }) });

describe("thêm/sửa sản phẩm chọn giao diện theo công tắc (#183)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: form cũ", async () => {
    cookie.value = "old";
    expect((await edit()).type).toBe(ProductForm);
    expect((await NewProductPage()).type).toBe(ProductForm);
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await edit()).type).toBe(ProductEditRex);
    expect((await NewProductPage()).type).toBe(ProductCreateRex);
  });
});
