/**
 * Go chỉ có cờ `include_deleted` (trả cả còn lẫn đã xoá), không có lọc "chỉ đã xoá",
 * nên lấy hết rồi lọc ở đây. Số sản phẩm nhỏ (≈200), lấy một lần là đủ.
 */
export function deletedOnly<T extends { deletedAt: string | null }>(rows: T[]): T[] {
  return rows
    .filter((r) => r.deletedAt)
    .sort((a, b) => (b.deletedAt ?? "").localeCompare(a.deletedAt ?? ""));
}
