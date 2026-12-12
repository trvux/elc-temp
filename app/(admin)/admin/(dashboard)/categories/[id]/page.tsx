import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { CategoryEditRex, categoryEditTitle } from "@/modules/category/presentation/components/CategoryEditRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await categoryEditTitle((await params).id) };
}

// Trang cũ sửa danh mục bằng hộp thoại ngay trên danh sách.
export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) redirect("/admin/categories");
  return <CategoryEditRex id={(await params).id} />;
}
