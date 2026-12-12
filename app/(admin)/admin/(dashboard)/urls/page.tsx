import { cookies } from "next/headers";
import { Suspense } from "react";

import { UrlLedger } from "@/modules/redirect/presentation/components/UrlLedger";
import { UrlsRex, UrlsRexSkeleton } from "@/modules/redirect/presentation/components/UrlsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Đường dẫn" };

export default async function UrlsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <UrlLedger />;
  return (
    <Suspense fallback={<UrlsRexSkeleton />}>
      <UrlsRex searchParams={searchParams} />
    </Suspense>
  );
}
