import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { canLinkZalo } from "@/modules/auth/domain/zalo";
import { getCurrentUser } from "@/modules/auth/server";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import ZaloLinkSection from "@/modules/auth/presentation/components/ZaloLinkSection";
import { getZaloLinkStatusAction } from "@/modules/auth/presentation/zaloActions";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

import AccountForm from "./account-form";
import AccountFormRex from "./account-form-rex";

export default async function AccountPage() {
  const user = await getCurrentUser(authRepo);
  if (!user) redirect("/login");

  // Only those Go lets use /admin/zalo/* are asked; Go checks the role again.
  const zalo = canLinkZalo(user.role) ? await getZaloLinkStatusAction() : null;
  const rex = (await cookies()).get(ADMIN_UI_COOKIE)?.value === ADMIN_UI_NEW;

  // Cùng dữ liệu cho hai giao diện; công tắc chỉ chọn vỏ (elc-temp#235).
  if (rex) {
    return (
      <AccountFormRex user={user}>
        {zalo && <ZaloLinkSection rex role={user.role} initialStatus={zalo} />}
      </AccountFormRex>
    );
  }
  return <AccountForm user={user}>{zalo && <ZaloLinkSection role={user.role} initialStatus={zalo} />}</AccountForm>;
}
