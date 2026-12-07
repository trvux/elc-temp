# Trợ năng và tương phản
- Chữ thường đạt 4,5 : 1, chữ lớn (≥24px, hoặc ≥18,66px đậm) đạt 3 : 1 (WCAG AA), ở cả sáng và tối.
- CI: `contrast-stage.mjs` đo bằng điểm ảnh thật (kể cả chữ trên gradient/kính), vùng lấy mẫu ở giữa chữ (bỏ góc bo của nút). Chạy được với `SEL` và tham số CSS để thử ca xấu.
- Focus nhìn thấy (2–3px màu brand), thao tác được bằng bàn phím, tôn trọng `prefers-reduced-motion` (tắt chuyển động) và `prefers-reduced-transparency` (tắt kính). Máy yếu: class `.lite` tắt kính.
- Màu không là kênh duy nhất truyền thông tin.
