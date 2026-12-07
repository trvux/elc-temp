# ADR-0004: HTML ngữ nghĩa và luật kích thước/overflow là bắt buộc, CI chặn
- **Trạng thái:** Accepted (yêu cầu bắt buộc của chủ dự án, 2026-12-07)
## Quyết định
Áp `rules/html-semantic.md` và `rules/size-overflow.md` cho mọi trang. CI chạy `audit.mjs` ở 4 độ rộng, `contrast-stage.mjs` (điểm ảnh thật), lint thiết kế.
## Lý do
SEO, GEO (AI trích dẫn cần cấu trúc rõ) và UX; lỗi kích thước nhỏ gây hỏng UI. Mỗi chốt chặn đã được thử hai chiều (sạch trên code đúng, bắt đúng trên code cố ý sai); đã bắt được lỗi thật: khối đảo màu không đảo, chữ phụ thiếu tương phản, menu hẹp bẻ dòng, vùng bấm <24px, lỗ hổng lint.
## Hệ quả
Trang không qua `audit.mjs` thì không merge.
