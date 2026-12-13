// Giao diện admin mới (elc-temp#171): MẶC ĐỊNH BẬT cho mọi quản trị viên từ 12/12. Ai muốn về bản cũ thì có cookie admin_ui=old (theo từng trình duyệt).
export const ADMIN_UI_COOKIE = "admin_ui";
export const ADMIN_UI_NEW = "rex";
export const ADMIN_UI_OLD = "old";

/** Không có cookie, hoặc cookie "rex": bản mới. Chỉ cookie "old" mới ra bản cũ. */
export function isAdminUiNew(cookieValue: string | undefined): boolean {
  return cookieValue !== ADMIN_UI_OLD;
}

// Công tắc giao diện mới của trang CÔNG KHAI: cookie riêng, không dính admin_ui. Bật admin cho người khác không đổi trang khách thấy.
export const PUBLIC_UI_COOKIE = "public_ui";
export const PUBLIC_UI_NEW = "rex";

// Chỉ các tài khoản này được thấy và bật xem trước giao diện mới của trang công khai (chủ dự án chốt 12/12). Kiểm cả ở server.
const PUBLIC_UI_PREVIEW_EMAILS = ["huynhdong1115@gmail.com"];

export function canPreviewPublicUi(email: string | null | undefined): boolean {
  return !!email && PUBLIC_UI_PREVIEW_EMAILS.includes(email.trim().toLowerCase());
}

/** Sáng/tối mặc định. Giao diện mới theo máy của người xem (như Rex, không có nút đổi); giao diện cũ giữ "light".
 *  Lựa chọn đã lưu (menu admin: Sáng, Tối, Theo máy) luôn thắng giá trị này. */
export function defaultThemeFor(uiCookie: string | undefined): "system" | "light" {
  return uiCookie === ADMIN_UI_NEW ? "system" : "light";
}
