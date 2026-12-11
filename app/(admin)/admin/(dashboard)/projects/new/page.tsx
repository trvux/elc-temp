import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ProjectEditRex } from "@/modules/project/presentation/components/ProjectEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm dự án" };

// Trang cũ thêm dự án bằng hộp thoại ngay trên danh sách.
export default async function NewProjectPage() {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/projects");
  return <ProjectEditRex id={null} />;
}
