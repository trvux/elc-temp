import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";
import { canSeeRouting, routingOverview } from "@/shared/lib/routing/overview";
import { ensureRoutingClient, statics } from "@/shared/lib/routing/start";
import { routingStats } from "@/shared/lib/routing/stats";

import { RoutingLegacy } from "./routing-legacy";
import { RoutingRex } from "./routing-rex";

// Router state of this process (elc-temp#67). Counts live in memory: a restart sets them to zero.
// Dữ liệu tính MỘT chỗ ở đây cho cả hai giao diện, để số liệu giống hệt nhau (elc-temp#237).
export default async function RoutingPage({ searchParams }: { searchParams: Promise<{ kiem?: string | string[] }> }) {
  await connection();
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");
  if (!canSeeRouting(user.role)) redirect("/admin");

  const { kiem } = await searchParams;
  const input = typeof kiem === "string" ? kiem : null;
  const mode = process.env.ROUTING || "on";
  const client = mode === "off" ? null : ensureRoutingClient();
  const view = routingOverview({
    mode,
    table: client?.table() ?? null,
    statics: statics(),
    status: client?.status() ?? null,
    stats: routingStats(),
    check: input,
  });

  const cookieStore = await cookies();
  if (cookieStore.get(ADMIN_UI_COOKIE)?.value !== ADMIN_UI_NEW) return <RoutingLegacy mode={mode} input={input} view={view} />;
  return <RoutingRex mode={mode} input={input} view={view} />;
}
