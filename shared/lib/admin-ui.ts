// Giao diện admin mới (elc-temp#171): MẶC ĐỊNH BẬT cho mọi quản trị viên từ 12/12. Ai muốn về bản cũ thì có cookie admin_ui=old (theo từng trình duyệt).
export const ADMIN_UI_COOKIE = "admin_ui";
export const ADMIN_UI_NEW = "rex";
export const ADMIN_UI_OLD = "old";

/** Không có cookie, hoặc cookie "rex": bản mới. Chỉ cookie "old" mới ra bản cũ. */
export function isAdminUiNew(cookieValue: string | undefined): boolean {
  return cookieValue !== ADMIN_UI_OLD;
}

// Giao diện mới của trang CÔNG KHAI (elc-temp#115): MẶC ĐỊNH BẬT cho mọi khách từ 13/12/2026 (landing, header, footer, tìm kiếm). Cookie riêng, không dính admin_ui.
// Chỉ cookie public_ui=old mới ra bản cũ (đường lui cho chủ dự án, xem công tắc trong menu admin). Trang con (chi tiết sản phẩm, danh sách, dự án...) giữ phần thân cũ trong khung header/footer mới.
export const PUBLIC_UI_COOKIE = "public_ui";
export const PUBLIC_UI_NEW = "rex";
export const PUBLIC_UI_OLD = "old";

/** Không có cookie, hoặc giá trị lạ: bản mới. Chỉ "old" mới ra bản cũ. */
export function isPublicUiNew(cookieValue: string | undefined): boolean {
  return cookieValue !== PUBLIC_UI_OLD;
}

// Chỉ các tài khoản này được thấy và bật xem trước giao diện mới của trang công khai (chủ dự án chốt 12/12). Kiểm cả ở server.
const PUBLIC_UI_PREVIEW_EMAILS = ["huynhdong1115@gmail.com"];

export function canPreviewPublicUi(email: string | null | undefined): boolean {
  return !!email && PUBLIC_UI_PREVIEW_EMAILS.includes(email.trim().toLowerCase());
}

/** Sáng/tối mặc định: theo máy của người xem (không có nút đổi, như Rex). Chỉ khi cố ý chọn bản cũ (admin_ui=old hoặc public_ui=old) mới giữ "light".
 *  Lựa chọn đã lưu (menu admin: Sáng, Tối, Theo máy) luôn thắng giá trị này. */
export function defaultThemeFor(adminCookie: string | undefined, publicCookie?: string): "system" | "light" {
  return adminCookie === ADMIN_UI_OLD || publicCookie === PUBLIC_UI_OLD ? "light" : "system";
}
