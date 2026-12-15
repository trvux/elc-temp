import { formatPrice } from "@/modules/catalog/domain"

// Cùng quy tắc làm tròn với bản đang chạy; chỉ thay ký hiệu "₫" (font mono nhấc nó lên lệch dòng) bằng "đ".
export const vnd = (price: number) => formatPrice(price).replace(/\s*₫/, "đ")
