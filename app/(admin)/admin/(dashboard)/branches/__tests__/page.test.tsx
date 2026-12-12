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
vi.mock("@/modules/branch/presentation/components/BranchManagement", () => ({ BranchManagement: () => null }));
vi.mock("@/modules/branch/presentation/components/BranchesRex", () => ({
  BranchesRex: () => null,
  BranchesRexSkeleton: () => null,
}));
vi.mock("@/modules/branch/presentation/components/BranchEditRex", () => ({
  BranchEditRex: () => null,
  branchEditTitle: async () => "",
}));

import { BranchManagement } from "@/modules/branch/presentation/components/BranchManagement";
import { BranchEditRex } from "@/modules/branch/presentation/components/BranchEditRex";
import { BranchesRex } from "@/modules/branch/presentation/components/BranchesRex";
import EditPage from "../[id]/page";
import NewPage from "../new/page";
import BranchesPage from "../page";

const page = () => BranchesPage({ searchParams: Promise.resolve({}) });
const edit = () => EditPage({ params: Promise.resolve({ id: "t1" }) });

describe("/admin/branches chọn giao diện theo công tắc (#216)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ; trang sửa/thêm mới về danh sách", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(BranchManagement);
    await expect(edit()).rejects.toThrow("redirect:/admin/branches");
    await expect(NewPage()).rejects.toThrow("redirect:/admin/branches");
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(BranchesRex);
    expect((await edit()).type).toBe(BranchEditRex);
    expect((await NewPage()).props.id).toBeNull();
  });
});
