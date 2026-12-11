import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { GroupEditRex } from "@/modules/group/presentation/components/GroupEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm nhóm danh mục" };

// Trang cũ thêm nhóm bằng hộp thoại ngay trên danh sách.
export default async function NewGroupPage() {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/group-categories");
  return <GroupEditRex id={null} />;
}
