import { cookies } from "next/headers";
import { Suspense } from "react";

import { CategoryManagement } from "@/modules/category";
import {
  CategoriesRex,
  CategoriesRexSkeleton,
} from "@/modules/category/presentation/components/CategoriesRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Danh mục" };

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <CategoryManagement />;
  return (
    <Suspense fallback={<CategoriesRexSkeleton />}>
      <CategoriesRex searchParams={searchParams} />
    </Suspense>
  );
}
