# Hỗ trợ trình duyệt và máy cũ (dựa trên khách thật của ELC)
Nguồn số liệu: GA4 của ELC, 180 ngày (4.788 phiên), `research/customer-evidence.md`.

## Bức tranh thật
- Thiết bị: điện thoại 55%, máy tính 44%. Hệ điều hành: Windows 34%, iOS 29%, Android 27%, Mac 6%.
- Trình duyệt: Chrome 67%, Safari 24%, Edge 4%, WebView Android 1,8%, Samsung 1,1%, Safari trong ứng dụng iOS 0,8%.
- **Khách đến từ Zalo/Messenger mở trang bằng WebView của ứng dụng**: Android dùng Android System WebView (phiên bản Chromium của máy), iOS dùng WKWebView (phiên bản Safari theo bản iOS). GA4 không tách riêng Zalo.
- Mức tối thiểu của bộ CSS hiện tại (Tailwind v4): Chrome 111, Safari 16.4, Firefox 128. **9,04% phiên của ELC nằm dưới mức này** (433/4.788), gồm cụm Chrome 99 trên Windows 10 (170 phiên, 26 sự kiện chính, nhiều khả năng là bot) và cụm **Chrome 102 trên Android 10 (52 phiên, 98 sự kiện chính, tức chuyển đổi cao)**. Chưa rõ cụm Android 10 là khách thật hay máy nội bộ.

## Luật
1. Mục tiêu tối ưu: Chrome/WebView ≥ 111, Safari ≥ 16.4. Dưới đó **trang vẫn phải đọc được và gửi được hồ sơ** (hạ cấp có kiểm soát), tới tối thiểu Chrome 99 và Safari 15.4.
2. Mọi màu dùng `color-mix()` hoặc `oklch()` (cần Chrome 111/Safari 16.2) phải có **bảng màu cố định dự phòng** trong `@supports not (color: color-mix(...))`. Bảng này **sinh tự động** (`v2/scripts/gen-fallback.mjs --write`), không sửa tay; CI chạy `--check` để bắt token đổi mà chưa sinh lại.
3. Hiệu ứng trang trí (kính mờ, `text-wrap: balance`, `svh`, `:has()`) phải hạ cấp êm (mất hiệu ứng, không mất nội dung/chức năng).
4. Trang `kiem-tra-may.html` cho biết một máy có những tính năng nào và nó đang chạy trong ứng dụng nào; dùng khi nhận báo lỗi từ khách hoặc nhân viên.
5. **Chưa kiểm trên engine cũ thật.** Dự phòng đã sinh nhưng chỉ được chứng minh ở mức "giá trị bằng màu thật". Cần Chromium cũ hoặc máy thật để chứng minh trang hiển thị đúng (xem `pending/DECISIONS.md`).

## Kết quả thử trên máy thật (2026-12-07)
Trang `kiem-tra-may.html` mở trên iPhone của chủ dự án: **Zalo (iOS 18.7)**, **Messenger (iOS 27.3)** và **Safari (iOS 18.7)** đều đạt 11/11 tính năng. Trình duyệt trong Zalo nhận diện được qua `Zalo iOS/... ZaloTheme/... ZaloLanguage/...` trong user-agent, Messenger qua `FBAN/FBIOS`. **Chưa thử:** Android (đặc biệt Chrome/WebView 99-110, Android 10), iOS dưới 16.4, và hiển thị thật của trang (mới thử bảng tính năng, chưa xem bố cục thật trong hai ứng dụng).

## Kết quả thử trên Chromium 102 thật (2026-12-07, mô phỏng Android 10 + Chrome 102)
Tải Chromium 102 (revision 991974, kho `chromium-browser-snapshots` chính thức của Google) và chạy bằng `puppeteer-core`. Kết quả:
- Trang chẩn đoán báo **thiếu 5/11**: `color-mix()`, `oklch()`, `:has()`, `svh`, `text-wrap: balance`. (Thiếu `:has()` ở Chrome 102 là thật; vòng focus quanh hàng lựa chọn mất, bù bằng `:focus-visible` của chính ô radio nếu cần.)
- **Bảng màu dự phòng hoạt động:** thẻ ra `rgb(242,242,242)`, viền đúng; 12/12 lượt `audit.mjs` (3 trang × 4 độ rộng) sạch, không cuộn ngang.
- **Lỗi thật tìm ra và đã sửa:** trong khối đảo màu (`.inverse`) chữ phụ và đường kẻ ra TRẮNG (mất hai tông) vì `.inverse` tự pha màu bằng `color-mix()` mà dự phòng chỉ phủ `:root`. `gen-fallback.mjs` nay đọc màu thật bên trong `.inverse` và sinh `.inverse { … }` + `.dark .inverse { … }`. Đã kiểm lại: Chrome 102 và Chrome mới cho màu giống nhau ở cả sáng và tối.
- Lệnh chạy: `CHROME_PATH=<đường dẫn Chromium 102> node v2/scripts/audit.mjs http://localhost:3199 / /mau`. Bản tải nằm ở thư mục tạm; muốn tải lại, xem revision ở trên.
- **Còn thiếu:** Chrome 102 trên WebView Android thật (khác Chromium bản mới ở một số chỗ), và GPU/CPU máy yếu.
