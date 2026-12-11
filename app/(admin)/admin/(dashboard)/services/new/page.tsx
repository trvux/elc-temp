import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ServiceEditRex } from "@/modules/service/presentation/components/ServiceEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm dịch vụ" };

// Trang cũ thêm dịch vụ bằng hộp thoại ngay trên danh sách.
export default async function NewServicePage() {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/services");
  return <ServiceEditRex id={null} />;
}
