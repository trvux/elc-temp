import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock("@/modules/category", () => ({ CategoryManagement: () => null }));
vi.mock("@/modules/category/presentation/components/CategoriesRex", () => ({
  CategoriesRex: () => null,
  CategoriesRexSkeleton: () => null,
}));
vi.mock("@/modules/category/presentation/components/CategoryEditRex", () => ({
  CategoryEditRex: () => null,
  categoryEditTitle: async () => "",
}));

import { CategoryManagement } from "@/modules/category";
import { CategoryEditRex } from "@/modules/category/presentation/components/CategoryEditRex";
import { CategoriesRex } from "@/modules/category/presentation/components/CategoriesRex";
import EditPage from "../[id]/page";
import NewPage from "../new/page";
import CategoriesPage from "../page";

const page = () => CategoriesPage({ searchParams: Promise.resolve({}) });
const edit = () => EditPage({ params: Promise.resolve({ id: "b1" }) });

describe("/admin/categories chọn giao diện theo công tắc (#193)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ; trang sửa/thêm mới về danh sách", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(CategoryManagement);
    await expect(edit()).rejects.toThrow("redirect:/admin/categories");
    await expect(NewPage()).rejects.toThrow("redirect:/admin/categories");
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(CategoriesRex);
    expect((await edit()).type).toBe(CategoryEditRex);
    expect((await NewPage()).props.id).toBeNull();
  });
});
