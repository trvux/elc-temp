import { cookies } from "next/headers";
import { Suspense } from "react";

import { BrandManagement } from "@/modules/brand";
import { BrandsRex, BrandsRexSkeleton } from "@/modules/brand/presentation/components/BrandsRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Thương hiệu" };

export default async function BrandsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <BrandManagement />;
  return (
    <Suspense fallback={<BrandsRexSkeleton />}>
      <BrandsRex searchParams={searchParams} />
    </Suspense>
  );
}
