import { cookies } from "next/headers";
import { Suspense } from "react";

import { ProductLineManagement } from "@/modules/product-line";
import {
  ProductLinesRex,
  ProductLinesRexSkeleton,
} from "@/modules/product-line/presentation/components/ProductLinesRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Dòng sản phẩm" };

export default async function ProductLinesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <ProductLineManagement />;
  return (
    <Suspense fallback={<ProductLinesRexSkeleton />}>
      <ProductLinesRex searchParams={searchParams} />
    </Suspense>
  );
}
