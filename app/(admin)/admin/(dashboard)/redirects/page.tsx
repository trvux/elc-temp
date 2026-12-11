import { cookies } from "next/headers";
import { Suspense } from "react";

import { RedirectManagement } from "@/modules/redirect/presentation/components/RedirectManagement";
import {
  RedirectsRex,
  RedirectsRexSkeleton,
} from "@/modules/redirect/presentation/components/RedirectsRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Chuyển hướng" };

export default async function RedirectsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <RedirectManagement />;
  return (
    <Suspense fallback={<RedirectsRexSkeleton />}>
      <RedirectsRex searchParams={searchParams} />
    </Suspense>
  );
}
