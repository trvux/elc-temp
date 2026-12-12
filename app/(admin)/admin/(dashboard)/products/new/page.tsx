import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { ProductForm } from "@/modules/catalog";
import { ProductCreateRex } from "@/modules/catalog/presentation/components/ProductCreateRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm sản phẩm" };

export default async function NewProductPage() {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");

  const cookieStore = await cookies();
  if (isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <ProductCreateRex />;

  return <ProductForm mode="create" currentUserRole={user.role} />;
}
