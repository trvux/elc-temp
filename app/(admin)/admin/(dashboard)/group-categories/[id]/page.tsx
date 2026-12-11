import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { GroupEditRex, groupEditTitle } from "@/modules/group/presentation/components/GroupEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await groupEditTitle((await params).id) };
}

// Trang cũ sửa nhóm bằng hộp thoại ngay trên danh sách.
export default async function EditGroupPage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/group-categories");
  return <GroupEditRex id={(await params).id} />;
}
