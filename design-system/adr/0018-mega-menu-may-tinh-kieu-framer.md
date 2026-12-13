# ADR-0018: mega menu máy tính kiểu Framer (bảng là phần nối dài của header), chuyển động theo token
- **Trạng thái:** Proposed, chờ chủ dự án duyệt. Ý tưởng do chủ dự án chọn ngày 2026-12-13 ("lấy idea bên Framer": hover Platform, Solutions, Resources). Rex không có mega menu máy tính nên `rules/interaction-motion.md` chưa có mục cho phần này.
- **Bổ sung:** `rules/interaction-motion.md` (thêm mục menu lớn máy tính). Không đổi token màu hay chữ; không thêm token mới.

## Bối cảnh
Mega menu cũ là hộp nổi bo góc, bám vào giữa header, nền đặc, hụt 5px hai bên, mỗi cột một cỡ chữ. Đo trên framer.com (2026-12-13): bảng là phần nối dài của thanh header (rộng hết bề ngang, cùng nền, trang sau mờ đi), cột bắt đầu thẳng lề logo, mỗi cột một nhãn xám nhỏ và các liên kết cùng cỡ, một dòng ngắn. Rex chỉ có thanh header mảnh nên không có mẫu.

## Quyết định
1. **Hình:** bảng mở ngay dưới header (`sideOffset 0`, `collisionPadding 0`), rộng bằng header, bo góc dưới `rounded-b-xl`, không viền trên, bóng `shadow-float`. Nền kính **cùng công thức với header**: `--paper` theo `--bar-mix` (76%) và `blur(var(--bar-blur)) saturate(1.4)`. Không token mới.
2. **Cột:** nhãn mono xám (`MonoLabel`) và liên kết cùng lề trái (10px), mọi liên kết 16px, cao tối thiểu 36px, tên dài cắt 2 dòng (`line-clamp-2`, `title` giữ tên đầy đủ). Cột rộng `w-64`, bắt đầu thẳng lề logo.
3. **Trang sau:** lớp mờ `ink 35%` phủ trang, nằm dưới header (`z-header` trừ 1) và dưới bảng (`z-popover`), không bắt chuột; hiện dần `--dur-sheet` `--ease-sheet`.
4. **Chuyển động:** mở và đổi mục dùng `--dur-sheet` `--ease-sheet` (không tự đặt số); đóng dùng `--dur-base`. Khi đổi mục: bảng đổi chiều cao, nội dung cũ trượt 24px và mờ đi, nội dung mới trượt vào từ phía đối diện (theo `data-activation-direction`). Đo ngày 2026-12-13: Dịch vụ sang Sản phẩm ~335ms, cao 390px xuống 370px.
5. **Chuột:** chờ mở 80ms, chờ đóng 220ms để rê chéo từ nút xuống bảng không đóng nhầm.
6. **Giảm chuyển động (`prefers-reduced-motion: reduce`):** bảng hiện và ẩn tức thì, lớp mờ không chạy hoạt hình.
7. Mục không có menu con (Tin tức, Giới thiệu) là liên kết thẳng có mũi tên `ArrowUpRight` 14px, như Updates/Docs của Rex.

## Chưa làm, chờ quyết
- Thẻ ảnh bên phải như Framer ("Updates"). Cần chọn nguồn (sản phẩm nổi bật hay dự án mới nhất).
- Tên dài của dịch vụ: hiện cắt 2 dòng. Muốn gọn như Framer (một đến hai từ) thì cần trường "tên ngắn" trong dữ liệu, phải đổi database nên không tự làm.
- Panel nền kính chồng lên video hero tối thì chữ hơi mờ. Đã thử nâng nền 92% nhưng chủ dự án muốn trong như header nên giữ 76%.
- Chưa kiểm bằng `audit-nav` (chưa có ca cho menu lớn máy tính) và chưa thử bật giảm chuyển động bằng tay.

## Hệ quả
Một kiểu mega menu duy nhất cho máy tính; số đo nằm ở `shared/components/rex/ui/navigation-menu.tsx` và `shared/styles/rex.css`. Muốn đổi thì sửa ADR này.
