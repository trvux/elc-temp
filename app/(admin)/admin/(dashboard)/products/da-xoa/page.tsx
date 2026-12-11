import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { DeletedProductsRex } from "@/modules/catalog/presentation/components/DeletedProductsRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Sản phẩm đã xoá" };

/** Chỉ có ở giao diện mới (#181); chưa bật thì về danh sách. */
export default async function DeletedProductsPage() {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/products");
  return <DeletedProductsRex />;
}
