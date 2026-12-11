import { cookies } from "next/headers";
import { Suspense } from "react";

import { PageManagement } from "@/modules/page/presentation/components/PageManagement";
import { PagesRex, PagesRexSkeleton } from "@/modules/page/presentation/components/PagesRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Trang tĩnh" };

export default async function PagesAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <PageManagement />;
  return (
    <Suspense fallback={<PagesRexSkeleton />}>
      <PagesRex searchParams={searchParams} />
    </Suspense>
  );
}
