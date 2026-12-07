# Cơ chế học được từ Rex (đo 2026-12-07)
Nguồn: computed style và stylesheet của superlogical.com/rex (SvelteKit + Tailwind). **Đây là nghiên cứu cơ chế, không phải đặc tả để chép.** Ranh giới: `PRINCIPLES.md` mục 1.

| Cơ chế | Số đo | Cách ELC dùng (không chép bề mặt) |
|---|---|---|
| Công thức xuất hiện | trồi 12px, mờ 3px, so le 40ms, 0,6s, ease(.22,1,.36,1) (biến `--stagger-*`) | `rise` trong `v2/app/globals.css` |
| Bộ easing ít | ~4 đường cong, 0,15–0,6s | `--ease-out`, `--ease-sheet`, mốc 150/300/600ms |
| Một biến hình học | `--pane-radius: 14px` | `--radius: 14px`, thang 8,4/11,2/14 |
| Bo góc đồng tâm | 14 khối, 11 điều khiển trong, 999 nút | thang shadcn hệ số 0,8 |
| Màu từ bốn biến | ink #ececea, paper #10120f, muted #737b6f, rule = ink 14%; mọi màu khác `color-mix` | `--paper/--ink/--muted-ink/--brand` |
| Phân cấp hai tông | chữ 400, letter-spacing âm theo cỡ | `TwoTone` |
| Khối đồng nhất | lề và khe 6px; mỗi khối một thông điệp | `Pane`, lề/khe 8px (4pt) |
| Sản phẩm thật làm nhân vật, tự chuyển động | canvas/video thật; keyframes `tab-insert`, `chain-flow`... | **bản vẽ ELC + đường ống tự vẽ ra** (`InView` + `draw`) |
| Kính chỉ ở lớp nổi | thanh điều hướng: 76% paper, blur 10px, saturate 1,4 | `.glass` cho lớp nổi |
| Breakpoint | 56rem chính; 30/40/48/64/80rem | `md` = 56rem |

**Không chép (đã từng chép nhầm, đã sửa):** chia hero ô chữ + ô gradient + ô thiết bị, cửa sổ phần mềm + dock + điện thoại, cặp nút đặc/xám + hàng biểu tượng, hạt phim và gradient làm bản sắc.
Hạn chế khi đào: nhiều lệnh đọc bị chặn (dữ liệu có query/cookie), nên không xác định được thư viện JS.

## Đính chính (2026-12-07, đo trên trang docs của Rex, sáng và tối)
Bản trước ghi periwinkle `rgb(143,159,255)` là "màu nhấn duy nhất hay gặp" của Rex. **Sai.** Màu đó chỉ nằm trong ảnh terminal mô phỏng ở trang chủ. Số đo thật:
- `--color-focus`: **#873ac2** (sáng), **#c989fe** (tối): vòng focus `outline: 2px solid`, `outline-offset: 2px`.
- `--color-focus-wash`: nền nhạt cho mục điều hướng/tab đang focus hoặc đang chọn (`outline-offset: -2px`).
- `--color-accent`: **#ff8b5d** (cam), chỉ cho chữ mã nội tuyến (`rex`, `init.lua`).
- Nền sáng `#f5f5f4`, ink `#181d16`, rule = ink 12%. Phần còn lại của giao diện đơn sắc.
**Cơ chế đáng học:** màu focus là một token riêng, tách khỏi màu thương hiệu; chỉ hiện khi dùng bàn phím; mục đang chọn có nền nhạt từ chính màu đó.

## Liên kết (đo 2026-12-07, sáng và tối)
Chữ link LUÔN là ink; **gạch chân** đổi màu khi hover: nghỉ = `--color-muted` (`#b3b3b3` sáng, `#737b6f` tối), hover = ink; `transition: text-decoration-color 0.1s ease`; `text-underline-offset: 3px`; độ dày `auto`. Bản ELC đậm hơn một chút ở trạng thái nghỉ (ink 45%) để gạch chân đạt tương phản.
