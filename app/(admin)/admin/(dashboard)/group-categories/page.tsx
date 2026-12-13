import { cookies } from "next/headers";
import { Suspense } from "react";

import { GroupManagement } from "@/modules/group";
import {
  GroupsRex,
  GroupsRexSkeleton,
} from "@/modules/group/presentation/components/GroupsRex";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Nhóm danh mục" };

export default async function GroupsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) return <GroupManagement />;
  return (
    <Suspense fallback={<GroupsRexSkeleton />}>
      <GroupsRex searchParams={searchParams} />
    </Suspense>
  );
}
