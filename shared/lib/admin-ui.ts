// Công tắc giao diện admin mới (elc-temp#171), theo từng trình duyệt của người dùng. Mặc định: giao diện cũ.
export const ADMIN_UI_COOKIE = "admin_ui";
export const ADMIN_UI_NEW = "rex";

/** Sáng/tối mặc định. Giao diện mới theo máy của người xem (như Rex, không có nút đổi); giao diện cũ giữ "light".
 *  Lựa chọn đã lưu (menu admin: Sáng, Tối, Theo máy) luôn thắng giá trị này. */
export function defaultThemeFor(uiCookie: string | undefined): "system" | "light" {
  return uiCookie === ADMIN_UI_NEW ? "system" : "light";
}
