import { notFound, redirect } from "next/navigation";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { canDeleteContent } from "@/shared/lib/admin-nav";

import { getNewsByIdAction } from "../actions";
import { NewsEditor } from "./news-editor";

export async function newsEditTitle(id: string) {
  const { data } = await getNewsByIdAction(id);
  return data ? `Sửa ${data.title}` : "Sửa tin tức";
}

/** Thêm (`id` rỗng) hoặc sửa tin tức (khuôn Biểu mẫu chi tiết). */
export async function NewsEditRex({ id }: { id: string | null }) {
  const [user, found, categories] = await Promise.all([
    getCurrentUser(authRepo),
    id ? getNewsByIdAction(id) : null,
    getCategoriesAction(),
  ]);
  if (!user) redirect("/login");
  if (found?.error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được bài viết</EmptyTitle>
          <EmptyDescription>{found.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (id && !found?.data) notFound();

  return (
    <NewsEditor
      // Lưu xong trang tải lại: dựng form mới theo dữ liệu vừa lưu.
      key={found?.data?.updatedAt ?? "moi"}
      news={found?.data ?? null}
      canDelete={!!id && canDeleteContent(user.role)}
      categories={categories.data ?? []}
    />
  );
}
