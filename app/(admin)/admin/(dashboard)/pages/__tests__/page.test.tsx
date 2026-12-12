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
vi.mock("@/modules/page/presentation/components/PageManagement", () => ({ PageManagement: () => null }));
vi.mock("@/modules/page/presentation/components/PagesRex", () => ({
  PagesRex: () => null,
  PagesRexSkeleton: () => null,
}));
vi.mock("@/modules/page/presentation/components/PageEditRex", () => ({
  PageEditRex: () => null,
  pageEditTitle: async () => "",
}));

import { PageManagement } from "@/modules/page/presentation/components/PageManagement";
import { PageEditRex } from "@/modules/page/presentation/components/PageEditRex";
import { PagesRex } from "@/modules/page/presentation/components/PagesRex";
import EditPage from "../[id]/page";
import NewPage from "../new/page";
import PagesPage from "../page";

const page = () => PagesPage({ searchParams: Promise.resolve({}) });
const edit = () => EditPage({ params: Promise.resolve({ id: "t1" }) });

describe("/admin/pages chọn giao diện theo công tắc (#214)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ; trang sửa/thêm mới về danh sách", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(PageManagement);
    await expect(edit()).rejects.toThrow("redirect:/admin/pages");
    await expect(NewPage()).rejects.toThrow("redirect:/admin/pages");
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(PagesRex);
    expect((await edit()).type).toBe(PageEditRex);
    expect((await NewPage()).props.id).toBeNull();
  });
});
