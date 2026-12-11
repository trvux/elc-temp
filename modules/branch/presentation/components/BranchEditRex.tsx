import { notFound, redirect } from "next/navigation";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { canDeleteContent } from "@/shared/lib/admin-nav";

import { getBranchByIdAction } from "../actions";
import { BranchEditor } from "./branch-editor";

export async function branchEditTitle(id: string) {
  const { data } = await getBranchByIdAction(id);
  return data ? `Sửa ${data.name}` : "Sửa chi nhánh";
}

/** Thêm (`id` rỗng) hoặc sửa chi nhánh (khuôn Biểu mẫu chi tiết). */
export async function BranchEditRex({ id }: { id: string | null }) {
  const [user, found] = await Promise.all([
    getCurrentUser(authRepo),
    id ? getBranchByIdAction(id) : null,
  ]);
  if (!user) redirect("/login");
  if (found?.error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được chi nhánh</EmptyTitle>
          <EmptyDescription>{found.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (id && !found?.data) notFound();

  return (
    <BranchEditor
      // Lưu xong trang tải lại: dựng form mới theo dữ liệu vừa lưu.
      key={found?.data?.updatedAt ?? "moi"}
      branch={found?.data ?? null}
      canDelete={!!id && canDeleteContent(user.role)}
    />
  );
}
