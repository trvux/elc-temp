import { cookies } from "next/headers";
import { Suspense } from "react";

import { BranchManagement } from "@/modules/branch/presentation/components/BranchManagement";
import { BranchesRex, BranchesRexSkeleton } from "@/modules/branch/presentation/components/BranchesRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Chi nhánh" };

export default async function BranchesAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <BranchManagement />;
  return (
    <Suspense fallback={<BranchesRexSkeleton />}>
      <BranchesRex searchParams={searchParams} />
    </Suspense>
  );
}
