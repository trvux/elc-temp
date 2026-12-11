import { notFound, redirect } from "next/navigation";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getProductsAction } from "@/modules/catalog/presentation/actions";
import { getCategoryByIdAction } from "@/modules/category/presentation/actions";
import { CategoryEditor } from "@/modules/category/presentation/components/category-editor";
import { getGroupsAction } from "@/modules/group/presentation/actions";
import { getProjectsAction } from "@/modules/project/presentation/actions";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { canDeleteContent } from "@/shared/lib/admin-nav";

export async function categoryEditTitle(id: string) {
  const { data } = await getCategoryByIdAction(id);
  return data ? `Sửa ${data.name}` : "Sửa danh mục";
}

/** Số sản phẩm và dự án đang gắn danh mục, để hộp xác nhận xoá nói rõ. Null: không đếm được. */
async function linkedCounts(id: string) {
  const [products, projects] = await Promise.all([
    getProductsAction({ categoryId: id, limit: 1 }, { withAuth: true }),
    getProjectsAction(),
  ]);
  if (products.error || projects.error) return null;
  return {
    products: products.totalCount,
    projects: (projects.data ?? []).filter((p) => p.categories?.some((c) => c.id === id)).length,
  };
}

/** Thêm (`id` rỗng) hoặc sửa danh mục (khuôn Biểu mẫu chi tiết). */
export async function CategoryEditRex({ id }: { id: string | null }) {
  const [user, category, groups] = await Promise.all([
    getCurrentUser(authRepo),
    id ? getCategoryByIdAction(id) : null,
    getGroupsAction(),
  ]);
  if (!user) redirect("/login");
  if (category?.error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được danh mục</EmptyTitle>
          <EmptyDescription>{category.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (id && !category?.data) notFound();
  const canDelete = !!id && canDeleteContent(user.role);

  return (
    <CategoryEditor
      // Lưu xong trang tải lại: dựng form mới theo dữ liệu vừa lưu.
      key={category?.data?.updatedAt ?? "moi"}
      category={category?.data ?? null}
      groups={groups.data.map((g) => ({ value: g.id, label: g.name }))}
      canDelete={canDelete}
      linked={id && canDelete ? await linkedCounts(id) : null}
    />
  );
}
