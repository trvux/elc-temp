import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import {
  HpPageEditRex,
  hpPageEditTitle,
} from "@/modules/hp-page/presentation/components/HpPageEditRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: await hpPageEditTitle((await params).id) };
}

// Trang cũ sửa trang công suất bằng hộp thoại ngay trên danh sách.
export default async function EditHpPagePage({ params }: { params: Promise<{ id: string }> }) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) redirect("/admin/hp-pages");
  return <HpPageEditRex id={(await params).id} />;
}
