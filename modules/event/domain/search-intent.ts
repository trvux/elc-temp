// Cờ "khách vừa bấm tìm" (elc-temp#254). Chỉ từ khoá do khách gửi từ ô tìm mới được ghi vào
// báo cáo; trang có ?search= mở thẳng (bot, Google, link dán, refresh) thì không có cờ nên không ghi.
const KEY = "elc_search_intent";

const clean = (term: string) => term.trim().replace(/\s+/g, " ").toLowerCase();

/** Gọi lúc khách gửi từ khoá, trước khi chuyển trang. */
export function markSearchIntent(term: string): void {
  try {
    window.sessionStorage.setItem(KEY, clean(term));
  } catch {
    /* sessionStorage bị chặn: không ghi từ khoá, không làm hỏng việc tìm */
  }
}

/** True đúng một lần cho từ khoá vừa được gửi; cờ bị xoá ngay. */
export function consumeSearchIntent(term: string): boolean {
  try {
    const stored = window.sessionStorage.getItem(KEY);
    if (stored === null) return false;
    if (stored !== clean(term)) return false;
    window.sessionStorage.removeItem(KEY);
    return true;
  } catch {
    return false;
  }
}
