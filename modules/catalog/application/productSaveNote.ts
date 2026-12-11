import { PRODUCT_STATUS, type ProductStatus } from "../domain/constants";

/**
 * Dòng trạng thái cạnh nút Lưu. Sản phẩm đang hiện thì Go cho lưu thẳng (không qua duyệt),
 * nên báo trước để người sửa biết khách sẽ thấy ngay.
 */
export function saveNote(dirty: boolean, status: ProductStatus): string {
  const live = status === PRODUCT_STATUS.PUBLISHED;
  if (dirty) {
    return live
      ? "Có thay đổi chưa lưu. Sản phẩm đang hiện: lưu là khách thấy ngay trên website."
      : "Có thay đổi chưa lưu. Lưu xong mới đổi trạng thái được.";
  }
  return live ? "Mọi thay đổi đã lưu. Sản phẩm đang hiện trên website." : "Mọi thay đổi đã lưu.";
}
