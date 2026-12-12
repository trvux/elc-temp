import { cookies } from "next/headers";
import { Suspense } from "react";

import { RedirectManagement } from "@/modules/redirect/presentation/components/RedirectManagement";
import {
  RedirectsRex,
  RedirectsRexSkeleton,
} from "@/modules/redirect/presentation/components/RedirectsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Chuyển hướng" };

export default async function RedirectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <RedirectManagement />;
  return (
    <Suspense fallback={<RedirectsRexSkeleton />}>
      <RedirectsRex searchParams={searchParams} />
    </Suspense>
  );
}
