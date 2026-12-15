/** Ngày kiểu Việt Nam: "1 tháng 12, 2026". Rỗng khi không có ngày. */
export function formatArticleDate(iso?: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("vi-VN", { day: "numeric", month: "long", year: "numeric" });
}
