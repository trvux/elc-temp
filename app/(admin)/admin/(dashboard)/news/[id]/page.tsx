import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  NewsEditRex,
  newsEditTitle,
} from "@/modules/news/presentation/components/NewsEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await newsEditTitle((await params).id) };
}

// Trang cũ sửa bài viết bằng hộp thoại ngay trên danh sách.
export default async function EditNewsPage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/news");
  return <NewsEditRex id={(await params).id} />;
}
