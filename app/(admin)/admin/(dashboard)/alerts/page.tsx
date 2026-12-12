import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { receivesSystemAlerts } from "@/modules/auth/domain/zalo";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getAlertRecipientsAction } from "@/modules/alert-recipients/presentation/actions";
import {
  AlertRecipientsError,
  AlertRecipientsSkeleton,
  AlertRecipientsView,
} from "@/modules/alert-recipients/presentation/components/AlertRecipientsView";
import { ADMIN_UI_COOKIE, isAdminUiNew } from "@/shared/lib/admin-ui";

export const metadata = { title: "Ai nhận cảnh báo" };

async function Content() {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");
  if (!receivesSystemAlerts(user.role)) notFound();
  const res = await getAlertRecipientsAction();
  if (res.error !== null) return <AlertRecipientsError message={res.error} />;
  return <AlertRecipientsView data={res.data} me={{ name: user.name || user.username || "", email: user.email }} />;
}

// Trang chỉ có ở giao diện mới (công tắc theo người dùng); bản cũ không có trang này.
export default async function AlertsPage() {
  const cookieStore = await cookies();
  if (!isAdminUiNew(cookieStore.get(ADMIN_UI_COOKIE)?.value)) notFound();
  return (
    <Suspense fallback={<AlertRecipientsSkeleton />}>
      <Content />
    </Suspense>
  );
}
