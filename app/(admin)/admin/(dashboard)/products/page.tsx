import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { ProductManagement } from "@/modules/catalog";
import { ProductsRex, ProductsRexSkeleton } from "@/modules/catalog/presentation/components/ProductsRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Sản phẩm" };

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");

  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <ProductManagement />;
  return (
    <Suspense fallback={<ProductsRexSkeleton />}>
      <ProductsRex searchParams={searchParams} />
    </Suspense>
  );
}
