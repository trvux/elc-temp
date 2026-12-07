# ADR-0001: Ngôn ngữ thiết kế ELC
- **Trạng thái:** Accepted (màu đã được chủ dự án chốt 2026-12-07: "theo như bên Rex") · **Ngày:** 2026-12-07
## Bối cảnh
UI cũ làm theo cảm tính, không nhất quán (đo ở bản thử đầu: 13 cỡ chữ, 10 kiểu padding, 4 kiểu bo góc trong một màn). Cần một ngôn ngữ do token điều khiển.
## Quyết định
Bốn biến gốc (`--paper`, `--ink`, `--muted-ink`, `--brand`), mọi màu khác là `color-mix`; một biến `--radius: 14px` (8,4 / 11,2 / 14, nút 999, bo đồng tâm); thang chữ 12/14/16/24/40/56, chữ độ đậm 400 (nút 500), letter-spacing âm theo bậc, hai tông; lưới 4pt; viền 1px = ink 14%; không bóng; kính chỉ cho lớp nổi; chuyển động một công thức (trồi 12px + mờ 3px + so le 40ms + 0,6s). Sáng/tối theo hệ thống. Bỏ màu logo cũ (xanh/vàng) khỏi hệ màu. **Màu (chốt 2026-12-07):** giao diện đơn sắc (brand = ink); màu tím là token focus riêng `--focus` `#873ac2` (sáng) / `#c989fe` (tối), kèm `--focus-wash` 14% cho mục đang chọn (số đo từ Rex); không có màu brand thứ ba cạnh logo xanh+vàng giữ nguyên. Liên kết: chữ ink, gạch chân đổi từ `--link-line` sang ink khi hover (100ms). Periwinkle đã bỏ.
## Lý do
Số đo từ Rex cho cơ chế (không chép bề mặt, xem ADR 0006); test tự động chứng minh nhất quán: màn trang vào dùng 6 cỡ chữ, ≤5 padding, 3 gap, 3–4 bo góc đều nằm trong token.
## Hệ quả
`v2/app/globals.css` là nguồn duy nhất. Đổi ngôn ngữ = sửa file đó + ADR mới.
