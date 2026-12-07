/**
 * Thứ tự pane trên Tổng quan. Bản lưu (cookie) là chuỗi id cách nhau bởi dấu phẩy.
 * Id lạ hay trùng bị bỏ; pane chưa có trong bản lưu (vừa thêm vào code) nối vào cuối theo thứ tự mặc định.
 */
export function resolvePaneOrder(saved: string | undefined, defaults: readonly string[]): string[] {
  const known = new Set(defaults);
  const seen = new Set<string>();
  const order: string[] = [];
  for (const id of (saved ?? "").split(",")) {
    if (known.has(id) && !seen.has(id)) {
      seen.add(id);
      order.push(id);
    }
  }
  return [...order, ...defaults.filter((id) => !seen.has(id))];
}

export const PANE_ORDER_COOKIE = "elc_tong_quan_thu_tu";
