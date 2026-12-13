import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { ProductManagement } from "@/modules/catalog";
import { ProductsRex, ProductsRexSkeleton } from "@/modules/catalog/presentation/components/ProductsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Sản phẩm" };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");

  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <ProductManagement />;
  return (
    <Suspense fallback={<ProductsRexSkeleton />}>
      <ProductsRex searchParams={searchParams} />
    </Suspense>
  );
}
