# ADR-0019: ranh giới FE cũ / `v2/` / FE mới, và lưới pane của trang quảng bá thành token
- **Trạng thái:** Accepted (chủ dự án, 2026-12-13). Thay một phần ADR-0007 (đổi app một lần ở `v2/`).
- **Bổ sung:** `research/rex-mechanisms.md` mục 5 (bản đồ ngưỡng đo thêm), `tokens/README.md`, `README.md`.

## Bối cảnh
1. **Tài liệu trộn ba thứ.** README, `tokens/README.md`, `rules/` và vài ADR chỉ người đọc tới `v2/app/globals.css` và `v2/components`. Nhưng từ chốt 11/12 (elc-temp#171) giao diện mới không nằm ở `v2/` mà nằm cạnh bản cũ trong cùng app: `shared/components/rex/` và `shared/styles/rex.css`, bật bằng cookie, merge từng trang. Commit cuối vào `v2/` là 2026-12-08; từ 11/12 có 14 commit vào `rex/` và 0 vào `v2/`. Người đọc (và AI) dễ lấy token, component của nhầm bản.
2. **Số đo rải trong CSS.** Bố cục trang chủ viết thẳng `64rem`, `100rem`, `calc(100svh - 12px)`, `24.5rem`, `aspect-ratio: 1780 / 710`. Đo lại trên Rex (iframe ở 23 độ rộng, ba chiều cao cửa sổ 600/800/1000, 2026-12-13) thấy ELC lệch: Rex chia ba pane từ **1200px** chứ không phải 1600px, hai cột từ **900px** chứ không phải 1024px, hero cao `min(100svh − 12px, max(672px, 62,5vw))`, ảnh nền intro cao cố định **544px**.

## Quyết định
### A. Ranh giới ba phần
| | FE cũ | `v2/` | **FE mới (rex)** |
|---|---|---|---|
| Mã | `app/`, `shared/components/{ui,molecules,organisms}`, `modules/*/presentation` | `v2/` | `shared/components/rex/` (`ui/`, `patterns/`, `home/`), `shared/styles/rex.css`, trang trong `app/` kiểm cookie |
| Token | `app/globals.css` | `v2/app/globals.css` | **`shared/styles/rex.css`**, gắn qua `[data-ui="rex"]` |
| Trạng thái | chạy production | **đóng băng từ 2026-12-08**, giữ làm nguyên mẫu và nơi chứa các script `check-*`; không phát triển thêm | **đang làm**, bật theo người dùng (cookie `public_ui=rex`, `admin_ui`) |
| Dùng khi | khách thường, admin cũ | chỉ tham khảo, không import | mọi việc giao diện mới |
Quy tắc: không import chéo; không chép token từ bản này sang bản kia; việc giao diện mới đọc `shared/styles/rex.css` và `shared/components/rex/`. ADR-0007 đọc là lịch sử: phần "app mới ở `v2/`" không còn là hướng đi.

### B. Ngưỡng và chiều cao của lưới pane là token
Khai báo MỘT lần trong `shared/styles/rex.css`; luật CSS và trang chỉ dùng token, không viết số.
| Token | Giá trị | Đo từ Rex |
|---|---|---|
| `--breakpoint-pane2` | 56rem | một cột → hai cột (890 một cột, 900 hai cột); hàng đôi cùng mốc. Bằng ngưỡng chính 56rem của design-system |
| `--breakpoint-pane3` | 75rem | hai cột → ba pane (1199 hai, 1200 ba) |
| `--breakpoint-wide` | 100rem | **chỉ của ELC**: cột phải hero đủ rộng cho lề chữ 4.0625rem (pane 3 của Rex là khung điện thoại, không có chữ) |
| `--pane-rail` | 24.5rem | cột trái hero 392px; từ 1568px thì 25% |
| `--pane-fill` | `calc(100svh - 12px)` | một pane đầy màn |
| `--pane-third` | `calc((100svh - 24px) / 3)` | một phần ba cột đầy màn |
| `--hero-h-min`, `--hero-h-ratio`, `--hero-h` | 672px, 62,5vw, `min(fill, max(min, ratio))` | hero 672 (900, 1024), 750 (1200), 900 (1440, cao 1000), 788/988 khi chạm một màn |
| `--film-stage-h-max`, `--film-stage-h-ratio` | 544px, 60vw | ảnh nền intro 540 ở 900, 544 từ 1024 |
| `--film-reserve` | `clamp(7.7rem, 7.7rem + (100vw − 56.25rem) × 0.034, 9.9rem)` | chỗ chữ dưới đoạn intro, xấp xỉ Rex (123px → 158px) |
Tên `pane2/pane3/wide` thành tiện ích Tailwind (`pane2:grid-cols-2`) và dùng trong CSS qua `theme(--breakpoint-pane2)`. Muốn đổi số: sửa token, không sửa luật.

### C. Chốt chặn
`shared/components/rex/home/__tests__/hero-ba-cot.test.ts` đọc `rex.css` và `home-rex.tsx`: ba ngưỡng và các token phải có; `calc(100svh - 12px)` chỉ xuất hiện một lần; trang không có `min-[…]` hay `min-h-[…]`. Các script `check-*` của `v2/` **không** quét `shared/`; mở rộng chúng là việc riêng (xem Chưa làm).

## Chưa làm, chờ quyết
- Script `check-design`, `check-reuse`, `check-ui-drift` chưa quét `shared/components/rex` và `shared/styles/rex.css`, nên số viết thẳng ở các ô khác trong `rex.css` (chữ, lề, `48rem`, `64rem`) vẫn lọt. Chuyển dần khi chạm tới từng ô.
- Lệch còn lại sau khi áp token (đo 2026-12-13): intro thấp hơn Rex 4 đến 12px ở 1024 đến 1440; hero ELC không thể thấp hơn nội dung cột phải (cao 625 thay vì 588 ở cửa sổ cao 600); hàng đôi ở cửa sổ thấp (600) ELC thấp hơn Rex vì nội dung Rex dài hơn. Đó là khác nội dung, không phải khác lưới.
- Ô 04 trở đi của Rex (ba pane bằng nhau, v.v.) ELC chưa dựng: chưa có số để đưa thành token.

## Bổ sung 2026-12-13 (#251): ô 05 đến 07 và hàng ba pane
Đo thêm Rex ở 820, 900, 1024, 1200, 1440, 1920. Token mới trong `rex.css`:
| Token | Giá trị | Đo từ Rex |
|---|---|---|
| `--pane-pad` | 4.0625rem | lề ngang và lề trên của pane chữ lớn: 65px |
| `--pane-pad-y` | `min(4.5rem, 5vw)` | lề dọc pane chữ cao một màn: 45 / 60 / 72 ở 900 / 1200 / 1440 |
| `--pane-text` | `calc(1rem + 0.36vw)` | chữ dẫn của pane lớn: 19,2px ở 900 tới 22,9px ở 1920 |
| `--cards-pad-x` | `min(4rem, 3.5vw)` từ pane2 (1.5rem trên điện thoại) | hàng ba pane: 31,5 / 42 / 50,4 / 64px |
| `--cards-pad-y` | `max(2.5rem, 4vw)` từ pane2 (2.5rem trên điện thoại) | 40 / 48 / 57,6 / 76,8px |
| `--cards-media-h` | `min(16.8vw, 16.5rem)` từ pane2 (12rem trên điện thoại) | phần hình trong pane: 149 / 200 / 240 / 264px |
| `--cards-btn` / `--cards-btn-icon` | 1.75rem / 0.9375rem | nút điều khiển của Rex (Pause ở pane video): 28px, icon 15px, tròn, nền kính mờ |
| `--cards-btn-inset` | `clamp(14px, 1.6vw, 22px)` | nút cách mép phải và mép dưới pane: 14 ở 390 đến 900, 16 / 19 / 22 ở 1024 / 1200 / 1440 và 1920 |
Nút xem ảnh và tạm dừng nằm góc phải dưới của pane, nút phụ cách nút chính 6px (khe pane). Hai dải ảnh thành vòng xoay: dải trên cong lên, dải dưới cong xuống (Rex không có hình này, là ý của ELC).
| `--pane-half` | `calc((100svh - 12px) / 2)` | pane hình (ô trống) dưới 40rem: 394px khi cao 800, đo ở 390, 480, 576 |
| `--breakpoint-cards` | 36rem (576px) | pane trong hàng ba pane chuyển từ xếp dọc sang xếp ngang (hình nửa trái, chữ nửa phải); `--cards-row-h: clamp(12rem, 31vw, 16.75rem)` cho chiều cao (205 / 254 / 268 ở 600 / 820 / 895) |
| `--breakpoint-visual` | 40rem (640px) | từ đây pane hình vuông (`aspect-ratio: 1`) và tối đa `--pane-fill`: 628 / 688 / 788 ở 640 / 700 / 820 |
Pane chữ (ô 07) dưới pane2 dùng lại `--cards-pad-x` và `--cards-pad-y` (24px và 40px, đo ở Rex 390 đến 895), không có số riêng.
**Lưới tính năng** (pane dưới hàng ba pane, tám mục icon + tên + một câu; component `features-grid.tsx`). Đo Rex ở 16 độ rộng từ 390 đến 1920; số đo trùng ELC sau khi sửa ở mọi độ rộng:
| Token | Dưới 30rem | Từ 30rem (`--breakpoint-compact`) | Từ pane2 (896px) |
|---|---|---|---|
| `--feat-text` | `calc(0.84rem + 0.3vw)` | `calc(0.9rem + 0.324vw)` | như cột trước |
| `--feat-icon` | 2.5rem | `max(2.75rem, calc(2rem + 1.62vw))` | như cột trước |
| `--feat-gap-x` | 1rem | `max(1.5rem, 3vw)` | `min(3rem, 3vw)` |
| `--feat-gap-y` | 2.5rem | `max(3.5rem, 7vw)` | `min(6.5rem, 7vw)` |
| `--feat-pad-x` | `--cards-pad-x` | như cột trước | `--pane-pad` |
| `--feat-pad-y` | `--cards-pad-y` | như cột trước | `min(5.5rem, 6vw)` |
Lề dưới dày hơn lề trên `--feat-pad-extra` (0.5rem). Hai cột dưới pane2, bốn cột từ pane2 (trước đây là 64rem, lệch Rex), lưới tối đa 76rem. Chiều cao pane ELC cao hơn Rex khoảng 30px ở màn lớn vì mô tả của ELC dài hơn một dòng (nội dung, không phải lưới).
Bỏ token `--pane-third` (không còn pane cần chia ba cột đầy màn).
**Bố cục (quyết định của chủ dự án):** hàng đôi (ô trống | ô 07) rồi hàng ba pane bằng nhau từ pane2 (Rex ở 900 đã là ba pane 292px). Mỗi pane: hai dải ảnh cong xoay ở trên, tiêu đề và một câu mô tả ở dưới. Ba pane cũ 06a/06b/06c gộp thành một ô trống `pane-empty` để chủ dự án tự điền. Chữ trong hàng ba pane là **bản nháp**, chủ dự án sửa.
**Lệch còn lại:** chiều cao pane ở 900 và 1024 lệch Rex ±26px vì câu mô tả của ELC dài hoặc ngắn hơn Rex (khác số dòng chữ, không phải khác lưới); từ 1200 trở lên lệch tối đa 2px.

### Pane bàn phím keycap (ô 06, bên trái ô 07)
Pane trang trí (`aria-hidden` cho nội dung; tiêu đề `sr-only`), học cách Raycast: phím phẳng bo nhỏ, nền gradient sáng từ đáy, bốn lớp bóng mảnh; ánh sáng là cộng thêm (đèn rọi mép trên, bloom mờ, `screen`), độ đục thấp. Pane **luôn đen** ở cả giao diện sáng lẫn tối, cùng `--pane-black` với ô 4.

| Nhóm | Token |
|---|---|
| Nền | `--pane-black` (dùng chung ô 4), `--key-board` |
| Phím | `--key-h` (= cao pane/9,5, 36 đến 64px), `--key-gap`, `--key-text` (tối thiểu 12px), `--key-pad`, `--key-radius`, `--key-travel`, `--key-dim`, `--key-face-a/b`, `--key-ring/outline/shade/hi`, `--key-text-color` |
| Chuyển động | `--key-drift`, `--key-sway`, `--key-press`, `--key-hover`, `--key-breath` |
| Phím logo | `--key-face-lit`, `--key-face-top`, `--key-logo-shadow`, `--key-mask` |
| LED logo | `--led-blue/yellow/off`, `--led-on-dur`, `--led-step`, `--led-glow-blur/scale/bright/contrast/sat/base/peak` |
| Ánh sáng | `--light-top-a/b/c`, `--light-spill`, `--light-spill-size`, `--pane-edge-hi` |

Mỗi phím là liên kết về trang trả lời nỗi đau đó (44 phím, 7 đích: VRV, gió tươi, vệ sinh bảo trì, sửa chữa, lắp đặt, thu cũ đổi mới, `/form`; bảng `PAIN_TARGET`, đối chiếu nội dung từng trang 13/12/2026, test khóa đủ 44 phím). Bàn phím `aria-hidden` và link `tabindex=-1` (đã có khối `sr-only` cùng đích cho trình đọc màn hình, không thêm 44 điểm dừng Tab); `prefetch={false}`. Hành vi: con trỏ bàn tay, hover sáng và lún, nhấn lún sâu hơn (`--key-press-in`) rồi đi; trên điện thoại vuốt cuộn không kích hoạt, chạm đứng yên mới đi.

Logo LED (`logo-led.tsx`) là SVG nội tuyến, năm nét lấy nguyên từ `public/logo/elc-mark.svg`; bật lần lượt một lần khi vào khung nhìn; giảm chuyển động thì sáng sẵn. Logo ở header không đổi.

**Đối chiếu `rules/` (13/12/2026, tự kiểm vì `check-*` của v2 không quét `shared/`):** thời lượng dùng token `--dur-*` (`--key-hover` = base, `--key-press-in` = fast, `--led-on-dur` = reveal); hover trong `@media (hover: hover)`; `prefers-reduced-motion` tắt hết; tương phản chữ phím tắt tính 6,1 đến 6,4 : 1 (`--key-dim` 0,62; trước 3,7 : 1 là lỗi, đã sửa); cảm ứng phím cao tối thiểu 44px (`pointer: coarse`); khối chữ trợ năng hiện ra khi nhận focus, có viền focus. **Lệch có chủ ý, chờ chủ dự án chốt trong PR:** (1) rìa pane mờ dần bằng mặt nạ nên phím sát mép không đạt 4,5 : 1 (trang trí, vẫn có bản chữ trợ năng đầy đủ); (2) hover phím đổi hai thuộc tính (độ rõ và lún) như một việc "sáng lên", hover phím logo thêm quầng; (3) LED logo bật lần lượt so le 0,2s (quy tắc vào khung nhìn là 40ms) vì đây là hiệu ứng thương hiệu riêng, không phải vào khung nhìn; (4) chưa có `audit-hover` hay `contrast-stage` chạy trên `shared/` nên các số trên đo tay.

## Hệ quả
Một nơi định nghĩa lưới pane; đổi theo Rex là đổi vài token. Người đọc biết ngay mình đang ở FE cũ, `v2/` hay FE mới.
