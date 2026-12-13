import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DeletedProductsRex } from "@/modules/catalog/presentation/components/DeletedProductsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Sản phẩm đã xoá" };

/** Chỉ có ở giao diện mới (#181); chưa bật thì về danh sách. */
export default async function DeletedProductsPage() {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) redirect("/admin/products");
  return <DeletedProductsRex />;
}
