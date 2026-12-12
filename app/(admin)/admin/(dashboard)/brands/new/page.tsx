import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { BrandEditRex } from "@/modules/brand/presentation/components/BrandEditRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm thương hiệu" };

// Trang cũ thêm thương hiệu bằng hộp thoại ngay trên danh sách.
export default async function NewBrandPage() {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) redirect("/admin/brands");
  return <BrandEditRex id={null} />;
}
