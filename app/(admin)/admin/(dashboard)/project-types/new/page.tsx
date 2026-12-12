import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ProjectTypeEditRex } from "@/modules/project-type/presentation/components/ProjectTypeEditRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm loại công trình" };

// Trang cũ thêm loại bằng hộp thoại ngay trên danh sách.
export default async function NewProjectTypePage() {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) redirect("/admin/project-types");
  return <ProjectTypeEditRex id={null} />;
}
