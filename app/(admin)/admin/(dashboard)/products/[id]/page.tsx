import { notFound, redirect } from "next/navigation";

import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getAttributeDefinitionsAction } from "@/modules/attribute-definition/presentation/actions";
import { getBrandsAction } from "@/modules/brand/presentation/actions";
import { getProductByIdAction } from "@/modules/catalog";
import { ProductEditor } from "@/modules/catalog/presentation/components/product-editor";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { getProductLinesAction } from "@/modules/product-line/presentation/actions";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/ui/empty";
import { canDeleteContent } from "@/shared/lib/admin-nav";

const byName = (a: { label: string }, b: { label: string }) =>
  a.label.localeCompare(b.label, "vi");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { data } = await getProductByIdAction((await params).id, { withAuth: true });
  return { title: data ? `Sửa ${data.name}` : "Sửa sản phẩm" };
}

/** Sửa sản phẩm (khuôn Biểu mẫu chi tiết). ⌘K và danh sách Sản phẩm trỏ tới đây. */
export default async function EditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [user, product, categories, brands, lines, defs] = await Promise.all([
    getCurrentUser(authRepo),
    getProductByIdAction(id, { withAuth: true }),
    getCategoriesAction(),
    getBrandsAction(),
    getProductLinesAction(),
    getAttributeDefinitionsAction({ includeGlobal: true }),
  ]);
  if (!user) redirect("/login");
  if (product.error) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Không tải được sản phẩm</EmptyTitle>
          <EmptyDescription>
            {product.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  if (!product.data) notFound();

  return (
    <ProductEditor
      // Lưu hay đổi trạng thái xong, trang tải lại: dựng form mới theo dữ liệu vừa lưu.
      key={product.data.updatedAt}
      product={product.data}
      role={user.role}
      canDelete={canDeleteContent(user.role)}
      categories={categories.data
        .map((c) => ({ value: c.id, label: c.name }))
        .sort(byName)}
      brands={brands.data
        .map((b) => ({ value: b.id, label: b.name }))
        .sort(byName)}
      lines={lines.data}
      definitions={defs.data}
    />
  );
}
