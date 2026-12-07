# ADR-0009: Ngưỡng hỗ trợ trình duyệt và bảng màu dự phòng
- **Trạng thái:** Accepted (chủ dự án duyệt trong chat, 2026-12-07; còn thiếu bước thử Android thật) · **Ngày:** 2026-12-07
## Bối cảnh
Khách đến từ Zalo/Messenger (WebView của ứng dụng). Tailwind v4 và token `color-mix`/`oklch` yêu cầu Chrome 111/Safari 16.4. GA4: 9,04% phiên của ELC dưới mức đó, gồm một cụm Android 10 + Chrome 102 có tỉ lệ chuyển đổi cao.
## Quyết định
Tối ưu cho Chrome/WebView ≥ 111, Safari ≥ 16.4; hạ cấp có kiểm soát tới Chrome 99/Safari 15.4 bằng bảng màu cố định sinh tự động (`@supports not (color: color-mix(...))`), CI kiểm bảng này khớp token. Không dùng polyfill nặng.
## Hệ quả
Thêm một khối CSS sinh tự động vào `globals.css`; token đổi thì phải chạy lại `gen-fallback.mjs --write` (CI báo nếu quên). Chưa được kiểm trên engine cũ thật: cần Chromium cũ hoặc máy thật.
