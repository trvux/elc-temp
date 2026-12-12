import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  BranchEditRex,
  branchEditTitle,
} from "@/modules/branch/presentation/components/BranchEditRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await branchEditTitle((await params).id) };
}

// Trang cũ sửa trang bằng hộp thoại ngay trên danh sách.
export default async function EditBranchPage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) redirect("/admin/branches");
  return <BranchEditRex id={(await params).id} />;
}
