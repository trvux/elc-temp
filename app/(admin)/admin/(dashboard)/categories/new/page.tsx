import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { CategoryEditRex } from "@/modules/category/presentation/components/CategoryEditRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm danh mục" };

// Trang cũ thêm danh mục bằng hộp thoại ngay trên danh sách.
export default async function NewCategoryPage() {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) redirect("/admin/categories");
  return <CategoryEditRex id={null} />;
}
