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
vi.mock("@/modules/project", () => ({ ProjectManagement: () => null }));
vi.mock("@/modules/project/presentation/components/ProjectsRex", () => ({
  ProjectsRex: () => null,
  ProjectsRexSkeleton: () => null,
}));
vi.mock("@/modules/project/presentation/components/ProjectEditRex", () => ({
  ProjectEditRex: () => null,
  projectEditTitle: async () => "",
}));

import { ProjectManagement } from "@/modules/project";
import { ProjectEditRex } from "@/modules/project/presentation/components/ProjectEditRex";
import { ProjectsRex } from "@/modules/project/presentation/components/ProjectsRex";
import EditPage from "../[id]/page";
import NewPage from "../new/page";
import ProjectsPage from "../page";

const page = () => ProjectsPage({ searchParams: Promise.resolve({}) });
const edit = () => EditPage({ params: Promise.resolve({ id: "p1" }) });

describe("/admin/projects chọn giao diện theo công tắc (#205)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ; trang sửa/thêm mới về danh sách", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(ProjectManagement);
    await expect(edit()).rejects.toThrow("redirect:/admin/projects");
    await expect(NewPage()).rejects.toThrow("redirect:/admin/projects");
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(ProjectsRex);
    expect((await edit()).type).toBe(ProjectEditRex);
    expect((await NewPage()).props.id).toBeNull();
  });
});
