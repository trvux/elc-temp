import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { CategoryEditRex, categoryEditTitle } from "@/modules/category/presentation/components/CategoryEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await categoryEditTitle((await params).id) };
}

// Trang cũ sửa danh mục bằng hộp thoại ngay trên danh sách.
export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/categories");
  return <CategoryEditRex id={(await params).id} />;
}
