# Kiểm tay trước khi đổi app (những thứ CI không làm được)
CI chỉ có Chromium. Danh sách này người thật phải thử một lần trước R4 (#121), và khi đổi lớn về hộp thoại, form, hoặc điều hướng. Ghi kết quả vào PR.

## Trình duyệt và máy thật
- [ ] **Safari iOS** (iPhone thật): nhập form, hộp thoại, menu, toast, bàn phím ảo không che ô nhập, thanh địa chỉ co giãn không làm nhảy bố cục (`svh`), `env(safe-area-inset-*)` quanh tai thỏ.
- [ ] **Safari macOS** và **Firefox**: focus ring, bóng nổi (`shadow-surface/lift/float`, viền `edge`), kính (`.glass`), `color-mix` / bảng màu dự phòng, `<progress>`, bóng mép bảng cuộn.
- [ ] **Zalo, Messenger** (WebView): đã thử iPhone 2026-12-07; còn **Android thật** (xem `pending/DECISIONS.md` mục 4).
- [ ] **Chrome Android** trên máy cấu hình thấp: cuộn mượt, bấm phản hồi dưới 200ms (INP).

## Trợ năng bằng người dùng thật
- [ ] **VoiceOver** (macOS, iOS) đọc đúng: hộp thoại (tên, mô tả), hộp xác nhận nguy hiểm, `ErrorSummary` (đọc tiêu đề rồi từng lỗi), `Banner`, toast, bảng có `caption`, nhãn nút icon.
- [ ] **TalkBack** (Android): cùng danh sách trên.
- [ ] **Chỉ bàn phím** (tắt chuột): đi hết trang chủ, form hồ sơ, admin; không kẹt; thứ tự hợp lý.
- [ ] **Giảm độ trong suốt** (macOS: Accessibility > Display > Reduce transparency): `.glass` thành nền đặc.
- [ ] **Chế độ tương phản cao** (Windows) và **in** (Ctrl+P): xem trước thật, không chỉ CI.

## Quy tắc tooltip (ADR-0011)
Tooltip chỉ là phần thêm cho người dùng chuột. Thông tin quan trọng luôn nằm ngoài tooltip: chữ hiện sẵn hoặc `aria-label`. Nút/liên kết chỉ có icon BẮT BUỘC có nhãn (CI `audit-env` bắt). Không dùng tooltip cho thao tác chỉ có trên cảm ứng.
