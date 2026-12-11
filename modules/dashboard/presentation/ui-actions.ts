"use server";

import { cookies } from "next/headers";

import { ADMIN_UI_COOKIE, ADMIN_UI_NEW } from "@/shared/lib/admin-ui";

// Chỉ là tuỳ chọn hiển thị: không mở thêm quyền nào, nên không kiểm vai trò.
export async function setAdminUiAction(useNew: boolean) {
  const store = await cookies();
  if (useNew) store.set(ADMIN_UI_COOKIE, ADMIN_UI_NEW, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  else store.delete(ADMIN_UI_COOKIE);
}
