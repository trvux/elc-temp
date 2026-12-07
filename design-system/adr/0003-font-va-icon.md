# ADR-0003: Font Geist + Geist Mono, icon Lucide
- **Trạng thái:** Accepted (icon do chủ dự án; font đo và chọn) · **Ngày:** 2026-12-07
## Quyết định
Font chữ **Geist** (giao diện), **Geist Mono** (số liệu, mã model, nhãn). Icon **Lucide** duy nhất; gỡ FontAwesome, Phosphor, Tabler khi đổi app.
## Lý do
Đã kiểm Google Fonts: Geist và Geist Mono có subset `vietnamese` thật; Instrument Sans, Figtree, Funnel Sans không có nên loại. Rex dùng Suisse Intl (có phí), ELC chỉ lấy cảm hứng.
## Hệ quả
`next/font` với subsets `latin, latin-ext, vietnamese`; `<html lang="vi">`. Cần kiểm dấu tiếng Việt khi thêm trọng lượng mới.
