# ADR-0008: Thang z-index, độ nổi, dòng cách tiếng Việt, tầng trạng thái và ổn định UI
- **Trạng thái:** Accepted (chủ dự án duyệt 2026-12-07, kèm yêu cầu bổ sung các ca bố cục: khối rộng hơn các khối cùng cấp làm tràn hoặc làm cả trang co lại, tab/bảng bị kéo khi cuộn dọc kèm ngang, cuộn lồng nhau: theo dõi ở issue #138) · **Ngày:** 2026-12-07
## Bối cảnh
Chủ dự án yêu cầu bổ sung những thứ ngoài kích thước và overflow cũng phá UI/UX, và tạo ngay các phần còn thiếu (trạng thái, z-index, bóng).
## Quyết định
1. **z-index:** thang 0/10/20/40/50/60 (raised/header/overlay/dialog/toast); tiện ích `z-*` tên theo vai trò; cấm số khác. shadcn đã dùng z-10 và z-50 nên nằm trong thang.
2. **Độ nổi:** khối phẳng không bóng; MỘT loại bóng `shadow-float` cho lớp nổi, cơ chế đo từ Rex: viền mảnh 0,5px + một lớp rộng (offset lớn, spread âm) + một lớp sát; luôn màu ĐEN (không dùng ink), nền tối đậm hơn (đo Rex: 0,25/0,30/0,10 sáng; 0,85/0,45/0,20 tối) (menu, popover, hộp thoại). Thống nhất lại `shadow-xs/md/lg/sm` của shadcn (checkbox, toggle, select, dropdown-menu, dialog, tabs).
3. **Dòng cách tiếng Việt:** đo bằng font thật, dấu chồng cần ≥ 1,216 × cỡ chữ; đặt d/h = 1,22 (đã thay bằng 1,25 ở ADR-0010), l = 1,25, nhãn mono hoa = 1,5. Ưu tiên đúng tiếng Việt hơn dáng chặt kiểu Latin. Muốn chặt hơn: ADR chấp nhận rủi ro đụng dấu.
4. **Tầng trạng thái:** `LoadingBlock`, `EmptyState`, `ErrorState`, `Busy`, `FieldMessage`, `StatusDot` (chấm màu cộng chữ). Màu báo lỗi đổi theo theme để đủ AA khi làm chữ.
5. **Ảnh và rich-text:** `Media` (bắt buộc alt/width/height + khung tỉ lệ), `Prose` + `.prose-elc` (bảng cuộn, ảnh co, code cuộn, iframe giữ tỉ lệ).
6. **Luật ổn định UI** nằm ở `rules/ui-stability.md`; chốt chặn mới: `audit-ux.mjs` (CLS, viewport, ô nhập ≥16px, tabindex, z-index, bàn phím, giảm chuyển động, phóng 200%, neo trang), `check-diacritics.mjs`.
## Lý do
Mỗi quy tắc xuất phát từ một lỗi thật bắt được khi kiểm: khung xương `animate-pulse` không tắt khi giảm chuyển động; ô nhập 14px khiến iPhone zoom; admin cuộn ngang ở chữ 200%; chữ báo lỗi đạt 3,42 : 1; dòng cách 1,06 chặt hơn nhu cầu dấu chồng.
## Hệ quả
`ui.lock.json` ghi thêm các file shadcn đã đổi (checkbox, toggle, select, dropdown-menu, dialog). Các chốt chặn tự đo cũng từng sai và đã sửa (chụp toàn trang làm lệch bố cục svh; chữ chưa ẩn hết do transition; nút viên thuốc lấy mẫu nhầm góc), nên mọi chốt chặn phải được thử trên ca cố ý sai trước khi tin.
