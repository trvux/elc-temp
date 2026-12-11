import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { ProductForm } from "@/modules/catalog";
import { ProductCreateRex } from "@/modules/catalog/presentation/components/ProductCreateRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thêm sản phẩm" };

export default async function NewProductPage() {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");

  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value === ADMIN_UI_NEW) return <ProductCreateRex />;

  return <ProductForm mode="create" currentUserRole={user.role} />;
}
