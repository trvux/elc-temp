import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  BranchEditRex,
  branchEditTitle,
} from "@/modules/branch/presentation/components/BranchEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await branchEditTitle((await params).id) };
}

// Trang cũ sửa trang bằng hộp thoại ngay trên danh sách.
export default async function EditBranchPage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/branches");
  return <BranchEditRex id={(await params).id} />;
}
