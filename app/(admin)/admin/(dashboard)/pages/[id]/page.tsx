import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  PageEditRex,
  pageEditTitle,
} from "@/modules/page/presentation/components/PageEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await pageEditTitle((await params).id) };
}

// Trang cũ sửa trang bằng hộp thoại ngay trên danh sách.
export default async function EditPagePage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/pages");
  return <PageEditRex id={(await params).id} />;
}
