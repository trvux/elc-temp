"use server";

import { cookies } from "next/headers";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { ADMIN_UI_COOKIE, ADMIN_UI_NEW, ADMIN_UI_OLD, PUBLIC_UI_COOKIE, PUBLIC_UI_OLD, canPreviewPublicUi } from "@/shared/lib/admin-ui";

// Chỉ là tuỳ chọn hiển thị: không mở thêm quyền nào, nên không kiểm vai trò.
export async function setAdminUiAction(useNew: boolean) {
  const store = await cookies();
  store.set(ADMIN_UI_COOKIE, useNew ? ADMIN_UI_NEW : ADMIN_UI_OLD, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}

// Xem trang công khai bản cũ / bản mới, chỉ cho trình duyệt này (cookie riêng, không đổi admin). Bản mới là mặc định cho mọi khách; đây là đường lui.
export async function togglePublicUiAction() {
  // Chỉ tài khoản được chốt mới bật được; người khác gọi trực tiếp cũng không đặt cookie.
  const user = await getCurrentUser(authRepo);
  if (!canPreviewPublicUi(user?.email)) return;
  const store = await cookies();
  if (store.get(PUBLIC_UI_COOKIE)?.value === PUBLIC_UI_OLD) store.delete(PUBLIC_UI_COOKIE);
  else store.set(PUBLIC_UI_COOKIE, PUBLIC_UI_OLD, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
