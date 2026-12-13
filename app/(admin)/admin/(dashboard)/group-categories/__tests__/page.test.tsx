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
vi.mock("@/modules/group", () => ({ GroupManagement: () => null }));
vi.mock("@/modules/group/presentation/components/GroupsRex", () => ({
  GroupsRex: () => null,
  GroupsRexSkeleton: () => null,
}));
vi.mock("@/modules/group/presentation/components/GroupEditRex", () => ({
  GroupEditRex: () => null,
  groupEditTitle: async () => "",
}));

import { GroupManagement } from "@/modules/group";
import { GroupEditRex } from "@/modules/group/presentation/components/GroupEditRex";
import { GroupsRex } from "@/modules/group/presentation/components/GroupsRex";
import EditPage from "../[id]/page";
import NewPage from "../new/page";
import GroupsPage from "../page";

const page = () => GroupsPage({ searchParams: Promise.resolve({}) });
const edit = () => EditPage({ params: Promise.resolve({ id: "b1" }) });

describe("/admin/group-categories chọn giao diện theo công tắc (#195)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ; trang sửa/thêm mới về danh sách", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(GroupManagement);
    await expect(edit()).rejects.toThrow("redirect:/admin/group-categories");
    await expect(NewPage()).rejects.toThrow("redirect:/admin/group-categories");
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(GroupsRex);
    expect((await edit()).type).toBe(GroupEditRex);
    expect((await NewPage()).props.id).toBeNull();
  });
});
