import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { BrandEditRex, brandEditTitle } from "@/modules/brand/presentation/components/BrandEditRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await brandEditTitle((await params).id) };
}

// Trang cũ sửa thương hiệu bằng hộp thoại ngay trên danh sách.
export default async function EditBrandPage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) redirect("/admin/brands");
  return <BrandEditRex id={(await params).id} />;
}
