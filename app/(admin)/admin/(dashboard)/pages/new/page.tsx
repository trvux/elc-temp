import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { PageEditRex } from "@/modules/page/presentation/components/PageEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm trang tĩnh" };

// Trang cũ thêm trang bằng hộp thoại ngay trên danh sách.
export default async function NewPagePage() {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/pages");
  return <PageEditRex id={null} />;
}
