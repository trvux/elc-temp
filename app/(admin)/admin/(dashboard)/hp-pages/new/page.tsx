import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { HpPageEditRex } from "@/modules/hp-page/presentation/components/HpPageEditRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm trang công suất" };

// Trang cũ thêm trang công suất bằng hộp thoại ngay trên danh sách.
export default async function NewHpPagePage() {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) redirect("/admin/hp-pages");
  return <HpPageEditRex id={null} />;
}
