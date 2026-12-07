# ADR-0013: Bóng ba bậc nhiều lớp, viền có hướng sáng, lớp màu phụ và token chuyển động (theo mã Rex)
- **Trạng thái:** Accepted (chủ dự án, 2026-12-08: "okay")
- **Ngày:** 2026-12-08 · **Người quyết:** chủ dự án · **Soạn:** Claude · Issue: #150
- **Thay:** mục bóng của ADR-0008 ("một loại `shadow-float`"). Các mục khác của ADR-0008 giữ nguyên.

## Bối cảnh
ADR-0012 chốt làm giống Rex. Đọc CSS thật của Rex (`research/rex-source.md`) cho thấy độ "art" nằm ở ba thứ ELC chưa có: (1) bóng là chồng nhiều lớp với khoảng cách nhân đôi, có ba bậc; (2) viền 1px là gradient trên/dưới (có hướng sáng) và đổi chiều theo chế độ; (3) các màu phụ (`soft`, `faint`, `wash`, `surface`) pha từ bốn màu gốc. ELC cũng chưa có token cho thời lượng, nên chuyển động dễ trôi.

## Quyết định
1. **Bóng ba bậc** trong `v2/app/globals.css` (`@theme`): `shadow-surface` (bề mặt thấp), `shadow-lift` (nút/biểu tượng nổi), `shadow-float` (lớp nổi lớn: menu, popover, hộp thoại, hộp tìm). Mỗi bậc chồng 3–8 lớp, khoảng cách/độ nhòe 1, 2, 4, 8, 16, 32, 48px, spread âm bằng nửa độ nhòe; lớp đầu là viền mảnh (đen ở sáng, ink ở tối). Độ đậm bằng biến `--sh-lo/mid/hi/ring` theo chế độ; **không** dùng `color-mix` trong bóng (trình duyệt cũ bỏ cả khai báo). Khối phẳng (Pane, thẻ) vẫn không bóng.
2. **Viền có hướng sáng:** tiện ích `edge` (nền `--fill`, mặc định `--surface`, ở `padding-box`; gradient `--edge-top` → `--edge-bottom` ở `border-box`). Sáng: đáy đậm hơn (6% → 16%); tối: đỉnh sáng hơn (18% → 5%). Trình duyệt không có `color-mix`: thành viền đơn màu `--border`.
3. **Lớp màu phụ:** `--soft` (ink 62%), `--faint` (muted 55% pha paper), `--wash` (ink 5%), `--surface` (ink 3% sáng / 10% tối). Có bảng dự phòng (`fallback-tokens.mjs`).
4. **Token chuyển động:** `--dur-fast/base/morph/sheet/reveal` (100/150/280/320/600ms) với tiện ích `duration-fast…reveal`; đường cong `ease-sheet`, `ease-morph`, `ease-reveal`, `ease-spring` (tiện ích Tailwind). `--ease-out` giữ làm tên cũ của `ease-reveal`.
5. **Mảnh dùng chung:** `components/patterns/surface.tsx` (`level`: surface/lift/float, `edge`, `pad`). Trang không tự ghép bóng/viền.
6. **Chốt chặn:** `check-design` cho phép `shadow-surface/lift/float`, chặn bóng khác; chặn `duration-<số>`, `delay-<số>`, `ease-linear/in/out/in-out` ngoài `components/ui`. Thử hai chiều trong `selftest`.

## Lý do và phương án đã loại
- **Giữ một `shadow-float`:** loại; không diễn tả được nút nổi và bề mặt thấp, nên trang sẽ tự chế bóng.
- **Dùng nguyên số đo của Rex:** độ đậm lấy gần Rex nhưng tính lại theo nền ELC (trắng `#fff`, không phải `#f5f5f4`); màu vùng chọn và nhấn cam của Rex không lấy (ELC không có màu nhấn).

## Hệ quả
- Mọi chỗ đang dùng `shadow-float` đổi sang bóng nhiều lớp mới (đã xem bằng ảnh ở sáng và tối: `/mau`, ô "Độ nổi").
- Chưa có chốt chặn đo bằng trình duyệt cho hover/chuyển động (`audit-motion`, `audit-hover`): vẫn ở `rules/interaction-motion.md` mục 11.
- Đảo ngược được: mọi giá trị nằm ở token.
