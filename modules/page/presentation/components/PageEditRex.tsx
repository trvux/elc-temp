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

import { getPageByIdAction } from "../actions";
import { PageEditor } from "./page-editor";

export async function pageEditTitle(id: string) {
  const { data } = await getPageByIdAction(id);
  return data ? `Sửa ${data.title}` : "Sửa trang tĩnh";
}

/** Thêm (`id` rỗng) hoặc sửa trang tĩnh (khuôn Biểu mẫu chi tiết). */
export async function PageEditRex({ id }: { id: string | null }) {
  const [user, found] = await Promise.all([
    getCurrentUser(authRepo),
    id ? getPageByIdAction(id) : null,
  ]);
  if (!user) redirect("/login");
  if (found?.error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được trang</EmptyTitle>
          <EmptyDescription>{found.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (id && !found?.data) notFound();

  return (
    <PageEditor
      // Lưu xong trang tải lại: dựng form mới theo dữ liệu vừa lưu.
      key={found?.data?.updatedAt ?? "moi"}
      page={found?.data ?? null}
      canDelete={!!id && canDeleteContent(user.role)}
    />
  );
}
