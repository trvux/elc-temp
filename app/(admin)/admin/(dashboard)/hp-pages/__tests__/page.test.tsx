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
vi.mock("@/modules/hp-page", () => ({ HpPageManagement: () => null }));
vi.mock("@/modules/hp-page/presentation/components/HpPagesRex", () => ({
  HpPagesRex: () => null,
  HpPagesRexSkeleton: () => null,
}));
vi.mock("@/modules/hp-page/presentation/components/HpPageEditRex", () => ({
  HpPageEditRex: () => null,
  hpPageEditTitle: async () => "",
}));

import { HpPageManagement } from "@/modules/hp-page";
import { HpPageEditRex } from "@/modules/hp-page/presentation/components/HpPageEditRex";
import { HpPagesRex } from "@/modules/hp-page/presentation/components/HpPagesRex";
import EditPage from "../[id]/page";
import NewPage from "../new/page";
import HpPagesPage from "../page";

const page = () => HpPagesPage({ searchParams: Promise.resolve({}) });
const edit = () => EditPage({ params: Promise.resolve({ id: "h1" }) });

describe("/admin/hp-pages chọn giao diện theo công tắc (#201)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ; trang sửa/thêm mới về danh sách", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(HpPageManagement);
    await expect(edit()).rejects.toThrow("redirect:/admin/hp-pages");
    await expect(NewPage()).rejects.toThrow("redirect:/admin/hp-pages");
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(HpPagesRex);
    expect((await edit()).type).toBe(HpPageEditRex);
    expect((await NewPage()).props.id).toBeNull();
  });
});
