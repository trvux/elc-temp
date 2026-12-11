import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { ServiceEditRex, serviceEditTitle } from "@/modules/service/presentation/components/ServiceEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await serviceEditTitle((await params).id) };
}

// Trang cũ sửa dịch vụ bằng hộp thoại ngay trên danh sách.
export default async function EditServicePage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/services");
  return <ServiceEditRex id={(await params).id} />;
}
