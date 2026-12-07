# Cân bằng màu: ba hàng rào theo Rex (ĐÃ CHỐT)
Chủ dự án chỉ ra (2026-12-07) theme thiếu luật 60-30-10: **60% màu chủ đạo (nền), 30% màu phụ, 10% màu nhấn.** Luật này đo bằng **diện tích** trên ảnh chụp thật, không bằng số lượng token.

## Đo thật hiện tại (`v2/scripts/check-balance.mjs`, 2026-12-07; sáng và tối cho kết quả như nhau)
| Trang | Nền (paper) | Bề mặt phụ (thẻ, khối xám) | Ink (chữ, nút, khối đảo màu) | Màu có sắc độ |
|---|---|---|---|---|
| Trang vào `/` (1440 và 390) | **8%** | **72%** | **20%** | 0% |
| Admin (bảng) | 92% | 6% | 2% | 0% |
| Mục tiêu 60-30-10 | 60 | 30 | 10 | (nằm trong 10) |
Trang vào lệch xa: các khối `Pane` phủ gần hết trang nên nền trắng chỉ còn là khe 8px; khối đảo màu `Quy trình` chiếm một nửa lượng ink. Admin thì ngược lại, gần như toàn nền.

## ĐÃ CHỐT 2026-12-07: theo Rex, ba hàng rào thay cho tỉ lệ cứng
Đo trang thật của Rex: trang docs 94% nền, 4% xám, 2% ink, **0% màu**; màu ở trang chủ nằm trong ảnh sản phẩm (gradient), không phải giao diện. Rex đơn sắc, không theo 60-30-10 theo nghĩa đen. Chủ dự án chọn "theo Rex". Luật là ba hàng rào, đo bằng `v2/scripts/check-balance.mjs --enforce` trên ảnh chụp thật, sáng và tối, 1440 và 390:
1. **Trung tính (nền + bề mặt phụ) ≥ 75%** diện tích.
2. **Ink (chữ, nút đặc, khối đảo màu) ≤ 25%.**
3. **Màu có sắc độ trong giao diện ≤ 2%** (màu nằm trong ảnh thật không tính; trang có ảnh thì đo vùng giao diện).
Trang quản trị cùng ba hàng rào. Không ép bố cục phải nhiều khoảng trắng. Đo ngày chốt: trang vào nền 8% + phụ 72% = 80% (đạt), ink 20% (đạt), màu 0% (đạt).
