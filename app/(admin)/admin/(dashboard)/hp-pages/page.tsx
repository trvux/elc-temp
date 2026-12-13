import { cookies } from "next/headers";
import { Suspense } from "react";

import { HpPageManagement } from "@/modules/hp-page";
import {
  HpPagesRex,
  HpPagesRexSkeleton,
} from "@/modules/hp-page/presentation/components/HpPagesRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Trang công suất" };

export default async function HpPagesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <HpPageManagement />;
  return (
    <Suspense fallback={<HpPagesRexSkeleton />}>
      <HpPagesRex searchParams={searchParams} />
    </Suspense>
  );
}
