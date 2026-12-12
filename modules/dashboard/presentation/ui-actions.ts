"use server";

import { cookies } from "next/headers";

import { ADMIN_UI_COOKIE, ADMIN_UI_NEW, PUBLIC_UI_COOKIE, PUBLIC_UI_NEW } from "@/shared/lib/admin-ui";

// Chỉ là tuỳ chọn hiển thị: không mở thêm quyền nào, nên không kiểm vai trò.
export async function setAdminUiAction(useNew: boolean) {
  const store = await cookies();
  if (useNew) store.set(ADMIN_UI_COOKIE, ADMIN_UI_NEW, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  else store.delete(ADMIN_UI_COOKIE);
}

// Bật/tắt giao diện mới của trang công khai, chỉ cho trình duyệt này (cookie riêng, không đổi admin).
export async function togglePublicUiAction() {
  const store = await cookies();
  if (store.get(PUBLIC_UI_COOKIE)?.value === PUBLIC_UI_NEW) store.delete(PUBLIC_UI_COOKIE);
  else store.set(PUBLIC_UI_COOKIE, PUBLIC_UI_NEW, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}
