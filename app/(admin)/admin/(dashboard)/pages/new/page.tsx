import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { PageEditRex } from "@/modules/page/presentation/components/PageEditRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm trang tĩnh" };

// Trang cũ thêm trang bằng hộp thoại ngay trên danh sách.
export default async function NewPagePage() {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) redirect("/admin/pages");
  return <PageEditRex id={null} />;
}
