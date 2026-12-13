# ADR-0019: ranh giới FE cũ / `v2/` / FE mới, và lưới pane của trang quảng bá thành token
- **Trạng thái:** Proposed, chờ chủ dự án duyệt (2026-12-13). Thay một phần ADR-0007 (đổi app một lần ở `v2/`).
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

## Hệ quả
Một nơi định nghĩa lưới pane; đổi theo Rex là đổi vài token. Người đọc biết ngay mình đang ở FE cũ, `v2/` hay FE mới.
