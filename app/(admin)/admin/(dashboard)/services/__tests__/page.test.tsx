import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("next/server", () => ({ connection: async () => undefined }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock("@/modules/service", () => ({
  ServiceManagement: () => null,
  getServicesAction: async () => ({ data: [] }),
}));
vi.mock("@/modules/category/presentation/actions", () => ({
  getCategoriesAction: async () => ({ data: [] }),
}));
vi.mock("@/modules/service/presentation/components/ServicesRex", () => ({
  ServicesRex: () => null,
  ServicesRexSkeleton: () => null,
}));
vi.mock("@/modules/service/presentation/components/ServiceEditRex", () => ({
  ServiceEditRex: () => null,
  serviceEditTitle: async () => "",
}));

import { ServiceEditRex } from "@/modules/service/presentation/components/ServiceEditRex";
import { ServicesRex } from "@/modules/service/presentation/components/ServicesRex";
import EditPage from "../[id]/page";
import NewPage from "../new/page";
import ServicesPage from "../page";

const page = () => ServicesPage({ searchParams: Promise.resolve({}) });
const edit = () => EditPage({ params: Promise.resolve({ id: "s1" }) });

describe("/admin/services chọn giao diện theo công tắc (#207)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ; trang sửa/thêm mới về danh sách", async () => {
    cookie.value = "old";
    const el = await page();
    expect(el.type).not.toBe(ServicesRex);
    expect(el.props.children?.type).not.toBe(ServicesRex);
    await expect(edit()).rejects.toThrow("redirect:/admin/services");
    await expect(NewPage()).rejects.toThrow("redirect:/admin/services");
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(ServicesRex);
    expect((await edit()).type).toBe(ServiceEditRex);
    expect((await NewPage()).props.id).toBeNull();
  });
});
