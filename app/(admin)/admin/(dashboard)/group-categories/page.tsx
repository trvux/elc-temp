import { cookies } from "next/headers";
import { Suspense } from "react";

import { GroupManagement } from "@/modules/group";
import {
  GroupsRex,
  GroupsRexSkeleton,
} from "@/modules/group/presentation/components/GroupsRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Nhóm danh mục" };

export default async function GroupsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <GroupManagement />;
  return (
    <Suspense fallback={<GroupsRexSkeleton />}>
      <GroupsRex searchParams={searchParams} />
    </Suspense>
  );
}
