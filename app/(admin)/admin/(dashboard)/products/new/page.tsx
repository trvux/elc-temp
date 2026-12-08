import { redirect } from "next/navigation";

import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getAttributeDefinitionsAction } from "@/modules/attribute-definition/presentation/actions";
import { getBrandsAction } from "@/modules/brand/presentation/actions";
import { ProductCreateForm } from "@/modules/catalog/presentation/components/product-create-form";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { canWriteContent } from "@/shared/lib/admin-nav";

export const metadata = { title: "Thêm sản phẩm" };

const byName = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label, "vi");

/** Thêm sản phẩm: tạo bản nháp với phần bắt buộc, rồi sang trang sửa. Vai không có quyền viết thì về danh sách. */
export default async function NewProductPage() {
  const [user, categories, brands, defs] = await Promise.all([
    getCurrentUser(authRepo),
    getCategoriesAction(),
    getBrandsAction(),
    getAttributeDefinitionsAction({ includeGlobal: true }),
  ]);
  if (!user) redirect("/login");
  if (!canWriteContent(user.role)) redirect("/admin/products");

  return (
    <ProductCreateForm
      categories={categories.data.map((c) => ({ value: c.id, label: c.name })).sort(byName)}
      brands={brands.data.map((b) => ({ value: b.id, label: b.name })).sort(byName)}
      definitions={defs.data}
    />
  );
}
