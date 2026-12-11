import { notFound, redirect } from "next/navigation";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getBrandByIdAction } from "@/modules/brand/presentation/actions";
import { BrandEditor } from "@/modules/brand/presentation/components/brand-editor";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { canDeleteContent } from "@/shared/lib/admin-nav";

export async function brandEditTitle(id: string) {
  const { data } = await getBrandByIdAction(id);
  return data ? `Sửa ${data.name}` : "Sửa thương hiệu";
}

/** Thêm (`id` rỗng) hoặc sửa thương hiệu (khuôn Biểu mẫu chi tiết). */
export async function BrandEditRex({ id }: { id: string | null }) {
  const [user, brand] = await Promise.all([
    getCurrentUser(authRepo),
    id ? getBrandByIdAction(id) : null,
  ]);
  if (!user) redirect("/login");
  if (brand?.error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được thương hiệu</EmptyTitle>
          <EmptyDescription>{brand.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (id && !brand?.data) notFound();

  return (
    <BrandEditor
      // Lưu xong trang tải lại: dựng form mới theo dữ liệu vừa lưu.
      key={brand?.data?.updatedAt ?? "moi"}
      brand={brand?.data ?? null}
      canDelete={!!id && canDeleteContent(user.role)}
    />
  );
}
