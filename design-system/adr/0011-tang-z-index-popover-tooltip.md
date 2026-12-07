# ADR-0011: Thêm tầng z-index popover và tooltip
- **Trạng thái:** Accepted (chủ dự án yêu cầu "bổ sung đủ" vì sẽ cài toàn bộ component shadcn, 2026-12-07) · **Ngày:** 2026-12-07 · Mở rộng ADR-0008 mục 1
## Bối cảnh
Thang cũ chỉ có raised/header/overlay/dialog/toast. shadcn đặt mọi lớp nổi (hộp thoại, menu, select, popover, tooltip) ở `z-50`. Menu mở từ trong hộp thoại chỉ nằm trên nhờ thứ tự DOM; tooltip cũng vậy. Khi cài đủ component sẽ có nhiều lớp nổi lồng nhau.
## Quyết định
Thang duy nhất theo vai trò: `raised 10 · header 20 · overlay 40 · dialog 50 · popover 55 · tooltip 58 · toast 60` (utility `z-raised/header/overlay/dialog/popover/tooltip/toast`).
- **dialog (50):** dialog, alert-dialog, sheet, drawer (và lớp phủ của chúng).
- **popover (55):** dropdown-menu, select, popover, hover-card, context-menu, menubar, navigation-menu, combobox, command-trong-popover: mọi lớp nổi mở từ trang HOẶC từ trong hộp thoại.
- **tooltip (58):** tooltip (luôn trên popover). Chỉ dùng khi có cách thay thế cho cảm ứng (không rê chuột được).
- **toast (60):** trên hết.
Sau mỗi `shadcn add`, thay `z-50` đúng vai trò (quy trình ở `rules/shadcn-process.md`).
## Chốt chặn
`check-design` quét `components/ui`: `z-50` chỉ được ở dialog/alert-dialog/sheet/drawer; z-số khác ngoài 0 và 10 bị chặn. `audit-dialog` mở hộp thoại thật, mở menu bên trong, đo `elementFromPoint` VÀ so z-index tính toán của menu với hộp thoại (menu phải lớn hơn: portal luôn đứng sau trong DOM nên chỉ so thứ tự DOM thì `z-50` cũng "thắng"). Trang `/mau/lop-noi` bắt buộc có menu (`--require-menu`). `audit-ux` chấp nhận đúng tám mức của thang.
## Hệ quả
Hai file shadcn đã sửa (`dropdown-menu`, `select`: `z-50` thành `z-popover`) ghi vào `ui.lock.json`. Thêm component mới phải chạy `check-design` (bắt `z-50` sai chỗ).
