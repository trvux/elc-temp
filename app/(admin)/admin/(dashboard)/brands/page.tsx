import { cookies } from "next/headers";
import { Suspense } from "react";

import { BrandManagement } from "@/modules/brand";
import { BrandsRex, BrandsRexSkeleton } from "@/modules/brand/presentation/components/BrandsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thương hiệu" };

export default async function BrandsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <BrandManagement />;
  return (
    <Suspense fallback={<BrandsRexSkeleton />}>
      <BrandsRex searchParams={searchParams} />
    </Suspense>
  );
}
