import { cookies } from "next/headers";

import { DashboardOverview } from "@/modules/dashboard/presentation/components/DashboardOverview";
import { DashboardRex } from "@/modules/dashboard/presentation/components/DashboardRex";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ ngay?: string }>;
}) {
  const cookieStore = await cookies();
  return cookieStore.get(ADMIN_UI_COOKIE)?.value === ADMIN_UI_NEW ? (
    <DashboardRex searchParams={searchParams} />
  ) : (
    <DashboardOverview />
  );
}
