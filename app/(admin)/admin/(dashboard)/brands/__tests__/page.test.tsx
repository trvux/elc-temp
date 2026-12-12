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
vi.mock("@/modules/brand", () => ({ BrandManagement: () => null }));
vi.mock("@/modules/brand/presentation/components/BrandsRex", () => ({
  BrandsRex: () => null,
  BrandsRexSkeleton: () => null,
}));
vi.mock("@/modules/brand/presentation/components/BrandEditRex", () => ({
  BrandEditRex: () => null,
  brandEditTitle: async () => "",
}));

import { BrandManagement } from "@/modules/brand";
import { BrandEditRex } from "@/modules/brand/presentation/components/BrandEditRex";
import { BrandsRex } from "@/modules/brand/presentation/components/BrandsRex";
import EditPage from "../[id]/page";
import NewPage from "../new/page";
import BrandsPage from "../page";

const page = () => BrandsPage({ searchParams: Promise.resolve({}) });
const edit = () => EditPage({ params: Promise.resolve({ id: "b1" }) });

describe("/admin/brands chọn giao diện theo công tắc (#191)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ; trang sửa/thêm mới về danh sách", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(BrandManagement);
    await expect(edit()).rejects.toThrow("redirect:/admin/brands");
    await expect(NewPage()).rejects.toThrow("redirect:/admin/brands");
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(BrandsRex);
    expect((await edit()).type).toBe(BrandEditRex);
    expect((await NewPage()).props.id).toBeNull();
  });
});
