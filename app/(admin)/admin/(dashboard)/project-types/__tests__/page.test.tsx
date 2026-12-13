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
vi.mock("@/modules/project-type", () => ({ ProjectTypeManagement: () => null }));
vi.mock("@/modules/project-type/presentation/components/ProjectTypesRex", () => ({
  ProjectTypesRex: () => null,
  ProjectTypesRexSkeleton: () => null,
}));
vi.mock("@/modules/project-type/presentation/components/ProjectTypeEditRex", () => ({
  ProjectTypeEditRex: () => null,
  projectTypeEditTitle: async () => "",
}));

import { ProjectTypeManagement } from "@/modules/project-type";
import { ProjectTypeEditRex } from "@/modules/project-type/presentation/components/ProjectTypeEditRex";
import { ProjectTypesRex } from "@/modules/project-type/presentation/components/ProjectTypesRex";
import EditPage from "../[id]/page";
import NewPage from "../new/page";
import ProjectTypesPage from "../page";

const page = () => ProjectTypesPage({ searchParams: Promise.resolve({}) });
const edit = () => EditPage({ params: Promise.resolve({ id: "t1" }) });

describe("/admin/project-types chọn giao diện theo công tắc (#210)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ; trang sửa/thêm mới về danh sách", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(ProjectTypeManagement);
    await expect(edit()).rejects.toThrow("redirect:/admin/project-types");
    await expect(NewPage()).rejects.toThrow("redirect:/admin/project-types");
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(ProjectTypesRex);
    expect((await edit()).type).toBe(ProjectTypeEditRex);
    expect((await NewPage()).props.id).toBeNull();
  });
});
