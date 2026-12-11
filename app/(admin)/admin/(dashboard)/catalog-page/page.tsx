import { cookies } from "next/headers";

import { CatalogPageEditRex } from "@/modules/catalog/presentation/components/CatalogPageEditRex";
import { CatalogPageManagement } from "@/modules/catalog/presentation/components/CatalogPageManagement";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Trang Tất cả sản phẩm" };

export default async function CatalogPagePage() {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <CatalogPageManagement />;
  return <CatalogPageEditRex />;
}
