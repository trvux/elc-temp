import { cookies } from "next/headers";

import { CatalogPageEditRex } from "@/modules/catalog/presentation/components/CatalogPageEditRex";
import { CatalogPageManagement } from "@/modules/catalog/presentation/components/CatalogPageManagement";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Trang Tất cả sản phẩm" };

export default async function CatalogPagePage() {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <CatalogPageManagement />;
  return <CatalogPageEditRex />;
}
