import { notFound, redirect } from "next/navigation";

import { getAttributeDefinitionsAction } from "@/modules/attribute-definition";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getBrandsAction } from "@/modules/brand";
import { getCategoriesAction } from "@/modules/category";
import { getHpPageByIdAction } from "@/modules/hp-page/presentation/actions";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { canDeleteContent } from "@/shared/lib/admin-nav";

import { HpPageEditor } from "./hp-page-editor";

export async function hpPageEditTitle(id: string) {
  const { data } = await getHpPageByIdAction(id);
  return data ? `Sửa ${data.name}` : "Sửa trang công suất";
}

/** Thêm (`id` rỗng) hoặc sửa trang công suất (khuôn Biểu mẫu chi tiết). */
export async function HpPageEditRex({ id }: { id: string | null }) {
  const [user, page, attributes, categories, brands] = await Promise.all([
    getCurrentUser(authRepo),
    id ? getHpPageByIdAction(id) : null,
    getAttributeDefinitionsAction(),
    getCategoriesAction(),
    getBrandsAction(),
  ]);
  if (!user) redirect("/login");
  const error = page?.error ?? attributes.error ?? categories.error ?? brands.error;
  if (error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được dữ liệu</EmptyTitle>
          <EmptyDescription>{error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (id && !page?.data) notFound();

  return (
    <HpPageEditor
      // Lưu xong trang tải lại: dựng form mới theo dữ liệu vừa lưu.
      key={page?.data?.updatedAt ?? "moi"}
      page={page?.data ?? null}
      options={{
        // Chỉ thuộc tính chọn một/nhiều có danh sách giá trị cố định để khớp (số, chữ, đúng/sai thì không).
        attributes: attributes.data
          .filter((a) => a.dataType === "select" || a.dataType === "multiselect")
          .map((a) => ({ code: a.code, name: a.name, options: a.options ?? [] })),
        categories: categories.data.map((c) => ({ id: c.id, name: c.name })),
        brands: brands.data.map((b) => ({ id: b.id, name: b.name })),
      }}
      canDelete={!!id && canDeleteContent(user.role)}
    />
  );
}
