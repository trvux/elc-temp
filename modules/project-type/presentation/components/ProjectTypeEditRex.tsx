import { notFound, redirect } from "next/navigation";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { getProjectsAction } from "@/modules/project/presentation/actions";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { canDeleteContent } from "@/shared/lib/admin-nav";

import { getProjectTypeByIdAction } from "../actions";
import { ProjectTypeEditor } from "./project-type-editor";

export async function projectTypeEditTitle(id: string) {
  const { data } = await getProjectTypeByIdAction(id);
  return data ? `Sửa ${data.name}` : "Sửa loại công trình";
}

/** Thêm (`id` rỗng) hoặc sửa loại công trình (khuôn Biểu mẫu chi tiết). */
export async function ProjectTypeEditRex({ id }: { id: string | null }) {
  const [user, found, categories, projects] = await Promise.all([
    getCurrentUser(authRepo),
    id ? getProjectTypeByIdAction(id) : null,
    getCategoriesAction(),
    // Chỉ để báo "xoá thì N dự án mất loại"; lỗi thì bỏ qua, không chặn trang sửa.
    id ? getProjectsAction() : null,
  ]);
  if (!user) redirect("/login");
  if (found?.error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được loại công trình</EmptyTitle>
          <EmptyDescription>{found.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (id && !found?.data) notFound();
  const projectCount = id ? (projects?.data ?? []).filter((p) => p.projectTypeId === id).length : 0;

  return (
    <ProjectTypeEditor
      // Lưu xong trang tải lại: dựng form mới theo dữ liệu vừa lưu.
      key={found?.data?.updatedAt ?? "moi"}
      projectType={found?.data ?? null}
      canDelete={!!id && canDeleteContent(user.role)}
      categories={categories.data ?? []}
      projectCount={projectCount}
    />
  );
}
