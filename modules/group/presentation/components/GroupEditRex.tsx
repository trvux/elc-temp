import { notFound, redirect } from "next/navigation";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { getGroupByIdAction } from "@/modules/group/presentation/actions";
import { GroupEditor } from "@/modules/group/presentation/components/group-editor";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { canDeleteContent } from "@/shared/lib/admin-nav";

export async function groupEditTitle(id: string) {
  const { data } = await getGroupByIdAction(id);
  return data ? `Sửa ${data.name}` : "Sửa nhóm danh mục";
}

/** Số danh mục thuộc nhóm (xoá nhóm là xoá mềm cả chúng). Null: không đếm được. */
async function childCount(id: string) {
  const { data, error } = await getCategoriesAction();
  return error ? null : data.filter((c) => c.groupId === id).length;
}

/** Thêm (`id` rỗng) hoặc sửa nhóm danh mục (khuôn Biểu mẫu chi tiết). */
export async function GroupEditRex({ id }: { id: string | null }) {
  const [user, group] = await Promise.all([
    getCurrentUser(authRepo),
    id ? getGroupByIdAction(id) : null,
  ]);
  if (!user) redirect("/login");
  if (group?.error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được nhóm danh mục</EmptyTitle>
          <EmptyDescription>{group.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (id && !group?.data) notFound();
  const canDelete = !!id && canDeleteContent(user.role);

  return (
    <GroupEditor
      // Lưu xong trang tải lại: dựng form mới theo dữ liệu vừa lưu.
      key={group?.data?.updatedAt ?? "moi"}
      group={group?.data ?? null}
      canDelete={canDelete}
      childCategories={id && canDelete ? await childCount(id) : null}
    />
  );
}
