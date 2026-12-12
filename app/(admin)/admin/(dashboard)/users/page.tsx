import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { UsersManagement } from "@/modules/admin-users";
import { UsersRex, UsersRexSkeleton } from "@/modules/admin-users/presentation/components/UsersRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export const metadata = { title: "Quản lý người dùng" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");
  if (user.role === "user") redirect("/admin");

  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <UsersManagement currentUserId={user.id} />;
  return (
    <Suspense fallback={<UsersRexSkeleton />}>
      <UsersRex searchParams={searchParams} currentUserId={user.id} />
    </Suspense>
  );
}
