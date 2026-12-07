# Rex: cơ chế ở cấp mã nguồn (đọc CSS thật, 2026-12-08)
Nguồn: 243 KB CSS tải về từ 9 trang superlogical.com (Helium, 2026-12-08). Đây là bằng chứng để **dựng lại cơ chế bằng token ELC**; không sao chép tệp CSS, tên lớp, tài sản. Luật áp dụng: `rules/interaction-motion.md`, ADR-0012.

## 1. Bảng token đầy đủ của Rex (sáng / tối)
**Bốn màu gốc**, mọi màu khác pha từ đây bằng `color-mix`:
| Token | Sáng | Tối | Vai trò |
|---|---|---|---|
| `--color-paper` | `#f5f5f4` | `#10120f` | nền (có biến thể `#191b17`, `#070708` cho ô tối) |
| `--color-ink` | `#181d16` | `#ececea` | chữ, viền, mọi lớp phủ |
| `--color-muted` | `#b3b3b3` | `#737b6f` | chữ phụ |
| `--color-accent` | `#ff8b5d` | (giữ) | **chỉ** mã nội tuyến, vùng chọn, chữ khớp tìm kiếm |

**Lớp dẫn xuất** (cái làm nên "chất"):
| Token | Công thức | Dùng |
|---|---|---|
| `--color-soft` | ink 62% (`#181d169e`) | chữ phụ đậm hơn muted, nút ☰ |
| `--color-faint` | muted 55% pha paper | chữ rất nhạt |
| `--color-wash` | ink 5% / 7% | nền rửa nhẹ (hover, chip) |
| `--color-rule` | ink 12% / 14% | đường kẻ |
| `--line` / `--line-lit` | ink 14% / 48% (oklab) | đường mảnh / đường đang sáng |
| `--pane` | ink 4% pha paper (sáng), 1,5% (tối) | nền ô |
| `--color-surface` / `--panel` | `#fff` / `#191c17` | bề mặt nổi (hộp tìm, khối mã) |
| `--color-focus` / `--focus-wash` | `#873ac2` / `#c989fe`; wash 9–12% | focus; `forced-colors`: `Highlight` |
| `--color-selection` | accent 45% (sáng) / 55% (tối) pha paper | `::selection` (chữ giữ ink; ảnh: trong suốt) |
| `--mark` | accent 20–22% | tô chữ khớp |
| `--hover` | ink 7% hoặc accent 8–9% pha panel | nền hover mục danh sách |

## 2. Viền "ánh sáng từ trên" (`.edge`)
Không dùng `border-color` một màu. Viền là **gradient dọc: trên khác dưới**, vẽ bằng hai lớp nền:
```
background: linear-gradient(var(--fill), var(--fill)) padding-box,
            linear-gradient(to bottom, var(--color-edge-top), var(--color-edge-bottom)) border-box;
border: 1px solid transparent;
```
- Sáng: `edge-top` ink 4%, `edge-bottom` ink 6–13% (đáy đậm hơn: vật nằm trên mặt bàn).
- Tối: `edge-top` ink 18%, `edge-bottom` ink 4% (đỉnh sáng hơn: ánh sáng chiếu từ trên xuống mép).
- Dùng cho: ô tìm kiếm, nút Search, khối mã, bảng trong bài. **Cơ chế đáng học nhất**: một đường 1px nhưng có hướng sáng, đổi chiều theo chế độ.

## 3. Bóng nhiều lớp nhân đôi
Mọi bóng là chồng 5–8 lớp, khoảng cách và độ nhòe **nhân đôi** (1, 2, 4, 8, 12/16, 32, 48), độ mờ mỗi lớp rất thấp (3–10%), lớp đầu là **viền 0,5px** thay cho border:
- `--shadow-lift` (nút nổi, icon): `0 0 0 .5px ink6%, 0 1px 1px -.5px, 0 2px 2px -1px, 0 4px 4px -2px, 0 8px 8px -4px, 0 12px 12px -6px` (sáng ink 3–5%; tối đen 20%).
- `--shadow-search` (hộp tìm, lớp nổi lớn): thêm `0 16px 16px -8px, 0 32px 32px -16px, 0 48px 64px -24px`; tối thêm `inset 0 1px 0 ink 5%` (gờ sáng mép trên).
- `--shadow-surface` (bề mặt thấp): 3 lớp 1/2/4px.
- `--pane-edge` (khung cửa sổ trong minh hoạ): viền 1px ink 9% + 2 lớp.
Spread âm bằng nửa độ nhòe (`-6px` cho `12px`) giữ bóng **dưới** vật, không loang ra hai bên. Kết quả: bóng mềm như thật thay cho một lớp đậm.

## 4. Header (mã thật)
```
.rex-nav.float { position: fixed; inset: 0 0 auto; z-index: 90;
  --hide: translateY(calc(-1 * var(--bar-height, 6rem) - 2px)); }
.rex-nav.float::before { /* kính là một lớp giả, không phải nền của header */
  background: color-mix(in srgb, var(--page) 86%, transparent);   /* tối: 86%, blur 20 */
  backdrop-filter: blur(20px) saturate(1.4);                      /* sáng (@media light): 76%, blur 10 */
  box-shadow: 0 .5px 0 color-mix(in srgb, var(--color-ink) 12%, transparent); /* đường chân 0,5px */
  position: absolute; inset: 0; z-index: -1; }
.rex-nav.float::before, logo, links { transform: var(--hide); transition: transform .32s var(--ease); }
.rex-nav.float.shown ... { transform: none; }
.rex-nav.float:not(.shown) { pointer-events: none; }
```
- Kính nằm ở `::before` nên trượt cùng logo/liên kết như một khối; khi ẩn, header **không bắt chuột**.
- Đường chân là **`box-shadow 0 .5px`** (nửa pixel), không phải border; có ở cả sáng và tối (đính chính: lần đo trước chỉ thấy ở tối vì sáng quá mảnh).
- Kính theo chế độ: **tối 86% paper, blur 20px**; **sáng 76% paper, blur 10px** (trong `@media (prefers-color-scheme: light)`); saturate 1,4 cả hai.
- `html:has(.menu.open) { overflow: hidden }`: khoá cuộn chỉ bằng CSS.

## 5. Menu điện thoại (mã thật)
```
.menu { position: fixed; inset: 0; z-index: 100; background: var(--page);
  transform: translate(100%); visibility: hidden;
  transition: transform .32s var(--ease), visibility 0s linear .32s; }
.menu.open { transform: none; visibility: visible; transition: transform .32s var(--ease); }
.menu-toggle { position: fixed; 40x40; border-radius: 999px; color: var(--soft);
  transition: color .1s, box-shadow .2s ease-out; z-index: 110; }
.menu-toggle.lifted { box-shadow: var(--shadow-lift); }   /* khi cuộn: nổi lên */
.menu-logo { position: fixed; z-index: 110; ... cùng transition }  /* logo riêng của menu, cùng nhịp */
```
- Mẹo `visibility 0s linear .32s` khi đóng và `visibility` không trễ khi mở: ẩn thật sau khi trượt xong, không cần JS.
- Nút ☰ và logo đứng **trên** lớp menu (z 110 > 100) nên không bị che, menu trượt dưới chúng.

## 6. Nút
- Chính: nền ink, chữ paper, bo 999, padding `.5rem .9rem` (lớn: `.8rem 1.4rem`, cỡ chữ `--text-small`), hover `opacity .82` trong 0,15s.
- Phụ: nền ink 5%, chữ ink 60%, hover nền ink 9%; ở dải cuối trang trượt `transform .32s` + `background .15s`.
- Tất cả `white-space: nowrap`.

## 7. Chữ (thang chảy)
| Token | Cỡ | Dòng | Tracking |
|---|---|---|---|
| `--text-xs` | .75rem | 1,33 | |
| `--text-nav` | .875rem | 1,2em | -0,01em |
| `--text-body` / `caption` | .9375rem | 1,5em / 1,4em | 0 / +0,04em (nhãn hoa) |
| `--text-heading` | 1,125rem | 1,3em | -0,015em |
| `--text-title` | 1,75rem | 1,15em | -0,02em |
| `--text-small`/`normal` | `min(calc(.3 * 1.2vw + 1rem), 1.54rem)` | 1,3em | -0,01em |
| `--text-h1` | `max(small*1,4, min(1,5vw+.5rem, 2,75rem))` | 1,15em | -0,02em |
| `--statement` | `clamp(1,6rem, 1,05rem + 1,7vw, 2,5rem)` | | |
| `--display` | `clamp(2rem, .9rem + 1,9vw, 4,25rem)` | | |
| `--measure` | `clamp(38rem, 38rem + (100vw - 90rem)*.2667, 46rem)` | độ dài dòng tối đa | |
Lưu ý ELC: dòng 1,15em không đủ cho dấu tiếng Việt (ADR-0010: ≥ 1,25).

## 8. Kích thước theo container và khoảng cách
- `--pane-gap: 6px`, `--pane-radius: 14px`, `--pane-round: 8px` (bo cấp trong), `--pane-inset: 1.5rem` (điện thoại) / `65px` (máy tính).
- `--gutter: clamp(1.25rem, 4vw, 3rem)`, `--pad: clamp(1.5rem, 4.5vw, 4.5rem)`, `--card-pad: clamp(1.75rem, 3vw, 2.5rem)`, `--col-gap: clamp(1.5rem, 3vw, 3rem)`.
- `--card-h: calc(100svh - 2 * var(--pane-gap))`: ô cao bằng màn hình trừ khe; dùng `svh` (không nhảy khi thanh địa chỉ điện thoại co giãn).
- Minh hoạ co giãn bằng **đơn vị tự định nghĩa** `--u: calc(min(100cqw, 36rem) / 520)` rồi mọi số đo viết `calc(N * var(--u))`: cả cụm co theo bề rộng ô như một bức ảnh vector.

## 9. Chuyển động (keyframes thật)
| Keyframe | Nội dung | Dùng |
|---|---|---|
| `fade-active-in-place` | opacity 1→0, `translateY(-.08em)` | chữ cũ rời đi khi đổi (vd từ khoá vision) |
| `rex-twin-in` | opacity 0, `scale .8` → bình thường | vật xuất hiện (nảy nhẹ từ nhỏ) |
| `row-in` / `row-out` | opacity 0 ↔ .3 | dòng nền mờ trong danh sách cuộn |
| `blink` | 50% opacity 0 | con trỏ terminal |
| `chain-flow` | `stroke-dashoffset -9px` | **đường nối chảy** (nét đứt chạy dọc đường) |
| `chain-spin` | `rotate: 1turn` | biểu tượng quay |
| `tab-scroll-fade-start/end` | đổi biến `--fade-start/end` 0 ↔ 2,5rem theo `scroll(self inline)` | mờ mép hàng tab cuộn ngang **chỉ phía còn nội dung** |
| `band`, `grain` | dải sáng, hạt phim | trang trí hero (**không chép**) |
| `--rise` | `1.8s cubic-bezier(.45,0,.25,1) .15s` | trồi chậm của hero |
- View transition trang: `::view-transition-old/new(root) { animation-duration: .28s }`; hộp tìm: nhóm `search` .28s `cubic-bezier(.2,.9,.3,1)`, bo 1,5rem.
- Mờ mép: dùng `mask-image` với biến (`--fade-x/y`, `--edge`), không phủ gradient màu (nên đúng ở mọi nền).

## 10. Áp vào ELC (đề xuất token, chờ lát code)
| ELC | Lấy cơ chế | Ghi chú |
|---|---|---|
| `--wash`, `--soft`, `--faint`, `--surface` | §1 | pha từ `--ink`/`--paper` có sẵn |
| `--edge-top`, `--edge-bottom` + tiện ích `.edge` | §2 | cho ô tìm, nút tìm, khối mã, bảng thông số, ô nhập |
| `--shadow-lift`, `--shadow-search`, `--shadow-surface` | §3 | thay một `--shadow-float` bằng 3 bậc nhiều lớp (cần ADR sửa ADR-0008 mục bóng) |
| Header kính ở `::before`, `pointer-events:none` khi ẩn; đường chân vẽ bằng `box-shadow` | §4 | lát header; độ dày 0,5px hay 1px (DESIGN mục 8 đang là 1px) là quyết định của ELC, đổi thì cần ADR |
| `visibility` trễ, z nút > z menu | §5 | lát menu |
| `--measure`, `svh`, `--u` theo container | §8 | trang bài, minh hoạ ống gió |
| `chain-flow` (nét đứt chảy) | §9 | **ống gió/ống gas chảy** của ELC: hợp với ngành |
| `mask-image` mờ mép theo cuộn | §9 | hàng tab/bộ lọc cuộn ngang trên điện thoại |
| `::selection` pha nhấn | §1 | ELC chưa có màu nhấn; dùng focus-wash hoặc ink |
