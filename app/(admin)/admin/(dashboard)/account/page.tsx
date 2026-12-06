import { redirect } from "next/navigation";

import { canReceiveZaloAlerts } from "@/modules/auth/domain/zalo";
import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import ZaloLinkSection from "@/modules/auth/presentation/components/ZaloLinkSection";
import { getZaloLinkStatusAction } from "@/modules/auth/presentation/zaloActions";

import AccountForm from "./account-form";

export default async function AccountPage() {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");

  // Only those Go lets use /admin/zalo/* are asked; Go checks the role again.
  const zalo = canReceiveZaloAlerts(user.role) ? await getZaloLinkStatusAction() : null;

  return (
    <AccountForm user={user}>
      {zalo && <ZaloLinkSection role={user.role} initialStatus={zalo} />}
    </AccountForm>
  );
}
