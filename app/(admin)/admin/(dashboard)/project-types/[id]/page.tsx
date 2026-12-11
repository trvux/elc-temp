import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  ProjectTypeEditRex,
  projectTypeEditTitle,
} from "@/modules/project-type/presentation/components/ProjectTypeEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await projectTypeEditTitle((await params).id) };
}

// Trang cũ sửa loại bằng hộp thoại ngay trên danh sách.
export default async function EditProjectTypePage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/project-types");
  return <ProjectTypeEditRex id={(await params).id} />;
}
