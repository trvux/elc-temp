import { cookies } from "next/headers";
import { Suspense } from "react";

import { BranchManagement } from "@/modules/branch/presentation/components/BranchManagement";
import { BranchesRex, BranchesRexSkeleton } from "@/modules/branch/presentation/components/BranchesRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Chi nhánh" };

export default async function BranchesAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <BranchManagement />;
  return (
    <Suspense fallback={<BranchesRexSkeleton />}>
      <BranchesRex searchParams={searchParams} />
    </Suspense>
  );
}
