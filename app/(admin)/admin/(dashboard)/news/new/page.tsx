import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { NewsEditRex } from "@/modules/news/presentation/components/NewsEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm tin tức" };

// Trang cũ thêm bài viết bằng hộp thoại ngay trên danh sách.
export default async function NewNewsPage() {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/news");
  return <NewsEditRex id={null} />;
}
