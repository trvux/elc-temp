# ADR-0014: `ui/` sửa thẳng theo token Rex và dùng trực tiếp; `patterns/` chỉ để ghép
- **Trạng thái:** Accepted. Duyệt: chủ dự án, 2026-12-08, trong phiên làm việc ("vậy thì mình áp dụng đi"; trước đó: "dùng cái token, các thứ đo được từ Rex và Superlogical, sửa như cách làm họ"; Rex/Superlogical là phong cách UI đã chọn, ADR-0012))
- **Thay một phần:** ADR-0005 (giữ ba tầng và chốt chặn, bỏ cách hiểu "mọi thứ trang dùng phải qua pattern")

## Bối cảnh
Bảng chọn component bản đầu (`rules/chon-component.md`) đề xuất tạo vỏ bọc 1-1 (`IconHint` bọc `tooltip`, `SettingSwitch` bọc `switch`...). Tra cách cộng đồng shadcn làm (2026-12-08): component shadcn là mã **của mình**, cách thông dụng là sửa thẳng `components/ui` theo token rồi dùng luôn; bọc 1-1 chỉ thêm một file và một tầng gián tiếp. Tầng ghép (shadcn gọi là blocks) dùng cho khối có ý nghĩa gồm nhiều component. Rex (SvelteKit + Tailwind, `research/rex-source.md`) cũng vậy: một bộ thành phần cơ bản có kiểu dáng sẵn, trang ghép trực tiếp.

## Quyết định
1. **`components/ui/`**: shadcn đã sửa thẳng theo token và cơ chế Rex (`rules/interaction-motion.md`: hover, nhấn, focus, chuyển động; `globals.css`: màu, bóng, bo, z). Trang và pattern **dùng trực tiếp** cho control đơn lẻ (nút, ô nhập, select, switch, tooltip, popover, dialog...). Mọi chỗ sửa ghi lý do trong `ui.lock.json` (ADR-0002).
2. **`components/patterns/`**: chỉ cho **khối ghép** nhiều thứ thành một đơn vị có nghĩa với ELC (`Pane`, `SiteHeader`, `ProductCard`, `SpecTable`, `SiteSearch`, `DataTable`...). **Không tạo vỏ bọc 1-1** quanh một component `ui/`.
3. **`components/features/`**: khối có dữ liệu/nghiệp vụ (biểu mẫu nhận hồ sơ, chi tiết sản phẩm).
4. Giữ chốt chặn của ADR-0005: `Card` là **khối**, không phải control đơn lẻ, nên trang không import `Card` (dùng `Pane`), không hằng chuỗi class, không lặp chuỗi class dài.
5. Kiểu dáng lệch Rex thì **sửa ở `ui/`** (một nơi), không vá ở trang hay pattern.

## Hệ quả
Ít file hơn, đổi kiểu dáng một nơi. Bảng `rules/chon-component.md` trỏ thẳng tới `ui/` cho control đơn, tới pattern cho khối ghép.
