import { notFound, redirect } from "next/navigation";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { getProjectTypesAction } from "@/modules/project-type/presentation/actions";
import { getServicesAction } from "@/modules/service/presentation/actions";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { canDeleteContent } from "@/shared/lib/admin-nav";

import { getProjectsAdminAction } from "../actions";
import { ProjectEditor } from "./project-editor";

async function findProject(id: string) {
  // Chưa có action lấy một dự án theo id; danh sách ít nên lấy hết rồi tìm.
  const res = await getProjectsAdminAction({ includeDeleted: false });
  return { error: res.error, data: res.data?.find((p) => p.id === id) ?? null };
}

export async function projectEditTitle(id: string) {
  const { data } = await findProject(id);
  return data ? `Sửa ${data.title}` : "Sửa dự án";
}

/** Thêm (`id` rỗng) hoặc sửa dự án (khuôn Biểu mẫu chi tiết). */
export async function ProjectEditRex({ id }: { id: string | null }) {
  const [user, project, types, categories, services] = await Promise.all([
    getCurrentUser(authRepo),
    id ? findProject(id) : null,
    getProjectTypesAction(),
    getCategoriesAction(),
    getServicesAction(),
  ]);
  if (!user) redirect("/login");
  if (project?.error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được dự án</EmptyTitle>
          <EmptyDescription>{project.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (id && !project?.data) notFound();

  return (
    <ProjectEditor
      // Lưu xong trang tải lại: dựng form mới theo dữ liệu vừa lưu.
      key={project?.data?.updatedAt ?? "moi"}
      project={project?.data ?? null}
      canDelete={!!id && canDeleteContent(user.role)}
      projectTypes={types.data ?? []}
      categories={categories.data ?? []}
      services={services.data ?? []}
    />
  );
}
