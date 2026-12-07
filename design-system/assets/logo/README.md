# Logo ELC
Nguồn gốc: `elc-temp/public/logo/logo.svg` (chỉ có biểu tượng chữ lồng E-L-C, chưa có chữ).
- `elc-mark-goc.svg`: bản gốc xanh + vàng. Trên nền tối, mảng xanh `#243F95` gần như mất (xem `research/previews/logo.html`).
- `elc-mark-don-sac.svg`: một màu `currentColor`, tự theo chữ nên đúng cả sáng và tối. Dùng trực tiếp trong HTML bằng `<svg>` nội tuyến hoặc đặt `color` cho phần tử cha.
- `elc-mark-ink-giu-vang.svg`: mảng lớn theo `currentColor`, giữ các mảng vàng.
Chưa chốt bản nào làm logo chính: xem `pending/DECISIONS.md` mục 2. Dưới 24px chi tiết nhòe: favicon cần bản đơn giản hóa riêng (việc còn lại).

## Ràng buộc (sếp chỉ đạo, 2026-12-07)
**Giữ nguyên màu logo, không đổi.** Do đó chỉ `elc-mark-goc.svg` dùng làm logo chính; hai bản đơn sắc và "giữ vàng" chỉ để tham khảo, KHÔNG dùng cho logo hiển thị. Trên nền tối: đặt logo trên tấm nền sáng bo góc (xem `research/previews/logo-trong-giao-dien.html`). Các màu còn lại của giao diện nên đơn sắc để logo là điểm màu duy nhất.

## Cập nhật 2026-12-07 (lần 2): đặt thẳng, có thể làm lại logo
Chủ dự án chốt **đặt logo thẳng, không tấm nền**, và có thể sẽ làm lại logo. Phương án "tấm nền sáng" bỏ. Hệ quả với logo hiện tại: ở chế độ tối mảng xanh gần như mất; đó là lý do nên làm logo mới.

### Yêu cầu cho logo mới (để hệ thiết kế khỏi phải đổi)
1. Đọc được trên **cả nền sáng và nền tối**: hoặc một bản màu đủ tương phản ở cả hai nền, hoặc hai bản (sáng/tối).
2. Có bản **đơn sắc** (một màu, tô bằng `currentColor`) để dùng ở chỗ cần.
3. Giữ rõ nét ở **16px và 32px** (favicon, tab trình duyệt): ít chi tiết nhỏ, không nét mảnh.
4. Có bản **kèm chữ ELC** (ngang) và bản **chỉ biểu tượng** (vuông).
5. Giao file **SVG** sạch (không ảnh nhúng, không phông chữ ngoài), kèm vùng trống an toàn quanh logo.
6. Nếu logo mới có màu: giao diện đơn sắc nên giữ nguyên để logo là điểm màu duy nhất.
