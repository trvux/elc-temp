import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { CategoryEditRex } from "@/modules/category/presentation/components/CategoryEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm danh mục" };

// Trang cũ thêm danh mục bằng hộp thoại ngay trên danh sách.
export default async function NewCategoryPage() {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/categories");
  return <CategoryEditRex id={null} />;
}
