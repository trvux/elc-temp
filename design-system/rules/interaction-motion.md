# Luật tương tác và chuyển động (theo Rex, ADR-0012)
Nguồn số đo: `research/rex-mechanisms.md` (Đo lần 2 đến 6, 2026-12-08) và `research/rex-source.md` (đọc CSS thật: token, viền có hướng sáng, bóng nhiều lớp, mã header/menu, keyframes). Đây là **nguồn duy nhất** cho hằng số chuyển động và hành vi tương tác; trang và component không tự đặt thời lượng hay đường cong. Mọi số là token trong `v2/app/globals.css`. Chữ "Kiểm" ở cuối mỗi mục là chốt chặn CI (danh sách ở mục 11); chữ **chưa có** nghĩa là phải viết (lát riêng).

## 1. Hằng số (token)
| Token | Giá trị | Dùng cho | Đo ở Rex |
|---|---|---|---|
| `--dur-fast` | 0,1s | hover của liên kết, nút icon, sidebar, neo tiêu đề, gạch chân | 0,1s |
| `--dur-base` | 0,15s | hover nút, viên lọc, đổi nền/chữ, opacity của nút chính | 0,15s |
| `--dur-morph` | 0,28s | nút bung thành hộp (tìm kiếm), hộp tìm đổ bóng | 0,28s |
| `--dur-sheet` | 0,32s | menu điện thoại, nút ☰ xoay, nút phụ trượt, header trượt | 0,32s (menu: đo từng khung ~340ms; header: CSS 0,32s, đo từng khung ~270ms vì đường cong ease-out mạnh nên phần cuối nhìn như đã dừng) |
| `--dur-reveal` | 0,6s | hiệu ứng vào khung nhìn (trồi 12px, mờ 3px, so le 40ms) | 0,6s |
| `--ease-sheet` | `cubic-bezier(.32,.72,0,1)` | mọi thứ **trượt** (menu, header, nút ☰) | khớp từng khung |
| `--ease-morph` | `cubic-bezier(.2,.9,.3,1)` | mọi thứ **biến hình** (nút → hộp) | khớp CSS |
| `--ease-reveal` | `cubic-bezier(.22,1,.36,1)` | hiệu ứng vào khung nhìn | khớp CSS |
| `--ease-spring` | `linear(...)` lò xo tắt dần, 0,29s (ELC tự lấy mẫu một lò xo tắt dần tới hạn; Rex dùng cùng kiểu, ~40 điểm) | vạch chọn trượt (`left, width`), tab, viên nền tảng | 0,292s (đọc từ CSS, **chưa đo từng khung**) |
Quy tắc: **một đường cong cho một loại chuyển động**; hai thứ cùng chuyển động (lớp menu và nút ☰) dùng **cùng đường cong và cùng thời lượng** để đồng bộ từng khung. Đường đi và đường về dùng cùng đường cong (đóng menu = chạy ngược, không có đường cong khác).
Token đã có trong `globals.css` (ADR-0013): `--dur-*` + tiện ích `duration-fast/base/morph/sheet/reveal`, `ease-sheet/morph/reveal/spring`.
Kiểm: `check-design` chặn `duration-<số>`, `delay-<số>`, `ease-linear/in/out/in-out` ngoài `components/ui` (có, thử hai chiều); đo bằng trình duyệt thật (`audit-motion`) **chưa có**.

## 2. Header
- **Thanh tràn ngang**, cao `--header-h` **56px (ELC tự chọn theo lưới 4pt; Rex 54px)**, kính theo Rex ở lớp `::before` của `.site-bar` (sáng 76% paper blur 10, tối 86% blur 20, saturate 1,4; token `--bar-mix`, `--bar-blur`), **không bo góc**, đường chân mảnh ở cả hai chế độ: Rex vẽ bằng `box-shadow: 0 .5px 0` ink 12% trên lớp kính `::before` (đọc mã, `research/rex-source.md` §4); ELC dùng cùng cách nhưng dày 1px, màu ink 14% theo `DESIGN.md` mục 8 (đổi sang 0,5px cần ADR); trên máy tính và trên điện thoại cùng một thanh (logo trái; liên kết và nút chính phải; điện thoại chỉ logo + ☰).
- **Trang có hero** (trang chủ, trang giới thiệu dạng ô lớn): header **ẩn ở màn đầu** (`translateY(-100%)`), hero tự chứa nút hành động chính. Khi cuộn qua hero (đã đo giữa 400 và 800px ở Rex; ELC: khi đã cuộn quá nửa chiều cao hero, cập nhật 2026-12-12 theo đo lại ở 390, 820, 1432) thêm `data-shown` thì header trượt xuống **`--dur-sheet` + `--ease-sheet`**; cuộn ngược về đầu trang thì trượt lên cùng đường cong. Logo và liên kết trượt **cùng nhau**, không đổi nền, bóng, opacity trong lúc trượt.
- **Trang nội dung** (sản phẩm, tin, tài liệu, chính sách): header **luôn hiện**, không trượt. (Rex ở trang changelog/docs để header không nền, chỉ mờ khi cuộn; ELC cho header luôn có kính vì cần tách khỏi nội dung dày, là điểm khác ghi ở ADR-0012 mục 9.)
- Liên kết văn bản không đổi gì khi hover; **nút chính đổi opacity 1 → 0,82** (`--dur-base`). Mục đang ở có `aria-current="page"`.
- Đã làm (#152): `SiteHeader` (`.site-bar`, prop `hero` + `HeroWatch`, trang có hero đánh dấu `[data-hero-section]`); khi ẩn mà focus bàn phím vào header thì header hiện (WCAG 2.4.11).
- Kiểm: `audit-visual` (có: thanh tràn ngang, không bo, có đường chân; trang có hero thì cuộn qua hero rồi đo) + **chưa có** `audit-nav` (ngưỡng ẩn/hiện, trượt cùng nhau, `prefers-reduced-motion` thì hiện ngay không trượt).

## 3. Menu điện thoại (dưới `md` = 56rem)
- Nút ☰ 40x40 bo 999 cố định ở mép phải thanh; hai thanh SVG nét 1,5 xoay **±45° thành X** tại chỗ, `--dur-sheet` `--ease-sheet`, `aria-expanded` + `aria-controls`, `aria-label` đổi "Mở menu"/"Đóng menu". Nút không dịch chỗ (logo và nút luôn đúng vị trí khi menu mở).
- Lớp menu: **toàn màn hình** (`position: fixed; inset: 0`), nền trang (không lớp tối bên ngoài), trượt `translateX(100% → 0)`, `--dur-sheet` `--ease-sheet`; đóng = chạy ngược; ẩn thật (`visibility: hidden` trễ đúng `--dur-sheet`) để không focus được khi đã đóng. Trang phía sau **không** dịch, không mờ.
- Nội dung: hàng logo + X, ô tìm kiếm, liên kết **22px** muted xếp dọc (hover/đang ở: ink), nút chính ở đáy; mục có cấp con đi sâu một cấp bằng trượt ngang cùng đường cong (đã có ở `MobileNav`, nằm ở PR #144, chưa vào `main`).
- Khoá cuộn trang khi mở; **Esc đóng**; chạm liên kết trong menu thì điều hướng và menu đóng.
- **Khác Rex (ADR-0012 mục 1):** khi mở, focus **vào** menu (nút X hoặc ô tìm), Tab **bị nhốt** trong menu, phần còn lại của trang `inert`; đóng thì **trả focus** về nút ☰.
- Đã làm (#152): `MobileNav` dùng Base UI Dialog (`SheetPopup` trần): lớp ngoài `.menu-layer` không trượt, lớp trong `.menu-slide` trượt; nút đóng `[data-mobile-menu-close]` nằm đúng chỗ nút ☰ và xoay thành X (`Burger`).
- Kiểm: `audit-dialog --mobile` (có: bẫy focus, Esc, trả focus) + `audit-visual` (có: phủ toàn màn hình, nền đặc, nút đóng đúng chỗ nút mở ±2px); **chưa có** kiểm đồng bộ từng khung nút/lớp menu và `inert` (thuộc `audit-nav`).

## 4. Tìm kiếm
- Máy tính: nút "Tìm" (kính lúp + chữ + phím tắt `⌘K`/`Ctrl K`) ở header và đầu menu; **bấm thì nút bung ra thành hộp** bằng View Transition (`view-transition-name: search`; `::view-transition-group(search)` bo `1.5rem`, `--dur-morph` `--ease-morph`, `overflow: clip`; `old/new` `object-fit: none; object-position: left top`). Trình duyệt không có View Transition: hộp hiện ngay không hiệu ứng (không dùng thay thế khác).
- Hộp: `<dialog>` modal, rộng 32rem (Rex đo 512px; 32rem là quy đổi), `max-height: min(36rem, 76vh)`, nền `--surface` + `edge`, `--shadow-float` (Rex dùng `--panel`, `--shadow-search`; ELC dùng token của mình), lớp phủ ink 16% sáng / đen 45% tối, không blur. Ô nhập 22px (đo ở Rex), `role="combobox"` + `aria-expanded` + `aria-controls` + `aria-activedescendant`; kết quả `role="listbox"`, nhóm `role="group" aria-labelledby`; chữ khớp tô nền nhạt; mục đang chọn có biểu tượng ↵ (đã thấy ở ảnh chụp, lần 3); nút `esc` là `<button aria-label="Đóng tìm kiếm">`.
- Hành vi: mở thì focus ở ô nhập; ↑↓ di chuyển; Enter mở mục; Esc đóng và **trả focus về nút Tìm**; xoá hết chữ thì hộp co về một hàng.
- Dữ liệu: **mã model** là kiểu tìm chính (121/308 truy vấn GSC tới trang sản phẩm là mã model; số của dự án ELC, xem `ia/khung-site.md`, không phải số đo từ Rex), rồi tên. Bản xem thử không nối máy chủ phải ghi rõ trên giao diện.
- Kiểm: **chưa có** `audit-search` (ARIA combobox đủ, Esc trả focus, nhóm có nhãn, ↑↓ đổi `aria-activedescendant`).

## 5. Hover, nhấn, focus
Mọi hover **bọc trong `@media (hover: hover)`** (không có hover giả trên cảm ứng). Mỗi phần tử chỉ làm **một việc** khi hover, theo bảng:
| Phần tử | Khi hover | Thời lượng |
|---|---|---|
| Liên kết trong bài | màu **gạch chân** muted → ink (chữ luôn ink); `text-underline-offset: 3px` | fast |
| Liên kết sidebar/điều hướng phụ | chữ 62% → 100% | fast |
| Nút icon, nút sao chép, nhãn muted | muted → ink | fast |
| Biểu tượng neo tiêu đề | opacity 0 → 1 và muted → ink | fast |
| Nút chính (đặc) | opacity 1 → 0,82 | base |
| Nút phụ (xám chìm) | nền ink 5% → 9% | base (có thể thêm trượt `translateX` nhẹ, `--dur-sheet`) |
| Viên lọc, tab | nền 0 → 5%, chữ muted → ink | base |
| Liên kết chân trang, tiêu đề bản tin | gạch chân hiện | tức thì |
| Ô (pane), thẻ tĩnh | **không đổi**; ô không phải nút thì không có hover | - |
Con trỏ `pointer` cho mọi thứ bấm được; ô và nhãn `default`. Không kết hợp (đổi màu + dịch + bóng) trừ ngoại lệ ghi trong bảng.
- **Focus** (khác Rex, ADR-0012 mục 3): mọi trang dùng token focus riêng (`outline: 2px solid var(--focus)`, offset 2px; `-2px` cho mục trong danh sách); chỉ hiện khi dùng bàn phím (`:focus-visible`).
- **Nhấn** (cảm ứng): vùng bấm ≥ 44px; không có hiệu ứng nhấn riêng ngoài trạng thái `:active` đổi nền như hover.
- Kiểm: **chưa có** `audit-hover` (đo trên trình duyệt thật: rê chuột vào từng phần tử bấm được; ≤ 1 nhóm thuộc tính đổi; thời lượng thuộc tập token; không đổi khi `(hover: none)`).

## 6. Tab, viên chọn, accordion
- **Vạch/nền chọn trượt** giữa các mục (tab, viên nền tảng, bộ lọc): một phần tử nền (`left`, `width`) trượt `--ease-spring` 0,29s; nhãn đang chọn ink, còn lại muted. `role="tablist/tab/tabpanel"`, `aria-selected`, mũi tên trái/phải đổi tab, Home/End nhảy.
- **Accordion điều khiển minh hoạ:** danh sách dòng chữ; dòng mở sáng ink và hiện ô nội dung (cao `0 → n`, ~0,4s ease-out, đo 390ms ở Rex, opacity giữ 1), các dòng khác muted, chevron xoay; đúng một dòng mở; ô minh hoạ bên cạnh đổi theo dòng đang mở. `<button aria-expanded aria-controls>`.
- Kiểm: **chưa có** (gộp vào `audit-hover`/`audit-nav` khi có trang dùng).

## 7. Vào khung nhìn và chuyển trang
- Công thức vào khung nhìn (đã có `InView`): trồi 12px + mờ 3px, so le 40ms, `--dur-reveal` `--ease-reveal`; chỉ chạy một lần; tắt khi `prefers-reduced-motion: reduce` (hiện ngay).
- Chuyển trang: view transition nhẹ (`fade-active-in-place`); không hiệu ứng nặng. Khi đang chuyển không khoá cuộn.
- Phương tiện **tự chạy** (video, canvas, minh hoạ tự động) có nút ⏸ nhìn thấy được (WCAG 2.2.2); dừng khi giảm chuyển động.

## 8. Trang lỗi (404, 403, 500...)
- 404: HTTP **404 thật**, `<meta name="robots" content="noindex">`, `<title>` riêng, **không** chuyển hướng. Một khung ô bo 14px chiếm cả màn; một câu thẳng ("Không có trang này"); nghệ thuật chuyển động của ELC (không dùng ba ký tự rơi của Rex): ví dụ ống gió tự vẽ ra rồi nối cụt, `aria-hidden`.
- **Phải có đường đi tiếp** (ADR-0012 mục 2): liên kết "Trang chủ", ô tìm mã model, 3 đường vào chính (Sản phẩm, Dịch vụ, Gửi bản vẽ). Tab phải có chỗ để focus.
- 404 **trong vùng docs/tài liệu** thì giữ khung (sidebar, tìm) và hiện thông báo nhỏ, không đẩy người dùng ra khỏi ngữ cảnh.
- Tham số lọc sai (`?platform=x`) **không lỗi**: rơi về "Tất cả".
- Kiểm: **chưa có** `audit-404` (status 404, noindex, ≥ 3 liên kết, có `<h1>`, mất mạng/500 dùng `StatusPage`).

## 9. Sáng và tối
- Hình học và chuyển động **giống hệt** ở hai chế độ; chỉ màu (cặp token trên `:root`/`.dark`) và tệp ảnh khác. Không viết giá trị riêng cho một chế độ trong component.
- Ô thường chênh nền **một bậc**, không viền, không bóng; tách ô bằng khe. Khối `.inverse` giữ tối ở cả hai chế độ (nút bên trong đảo theo).
- Khối mã: sáng thẻ trắng + viền 1px; tối nền sâu hơn, không viền.
- **Ảnh có nền hoặc màn hình: hai tệp** (`-dark` ở tối, chọn bằng `<picture><source media="(prefers-color-scheme: dark)">`); không `filter: invert`. Ảnh sản phẩm nền trắng: cắt nền và đặt trong ô, không đảo.
- `<meta name="theme-color">` **hai giá trị** theo `media`; **favicon** có cặp theo `media`; **vùng chọn chữ** (`::selection`) có màu riêng mỗi chế độ (nền ink + chữ paper, hoặc nền nhấn nhạt ở tài liệu).
- Kiểm: **chưa có** `check-theme-assets` (đủ cặp `theme-color`, favicon, mỗi `-dark` có bản sáng, không `invert`).

## 10. Chuyển động giảm, chạm, in
- `prefers-reduced-motion: reduce`: **mọi** chuyển động ở mục 2 đến 8 thành hiện/ẩn tức thì (header hiện ngay, menu hiện ngay, hộp tìm hiện ngay); chỉ giữ đổi màu.
- `(hover: hover)` bọc hover; `(pointer: coarse)` tăng vùng bấm lên 44px; `forced-colors` giữ viền và focus; `print` ẩn header, thanh dính, menu.
- Kiểm: `audit-ux` (có: giảm chuyển động, hoạt ảnh còn chạy thì đỏ) + `audit-env` (có: forced-colors, in); cảm ứng/`(hover: hover)` **chưa có** (xem `audit-hover`).

## 11. Danh sách chốt chặn CI phải thêm (mỗi cái một lát, kiểm hai chiều theo PRINCIPLES mục 8)
| # | Chốt chặn | Bắt lỗi nào | Ca sai trong selftest |
|---|---|---|---|
| 1 | `audit-motion` | thời lượng/đường cong ngoài token; không tôn trọng giảm chuyển động | `transition: 0.7s ease-in` |
| 2 | `audit-hover` | hover đổi > 1 nhóm thuộc tính; thời lượng ngoài token; hover không bọc `(hover:hover)` | nút dịch + đổ bóng + đổi màu |
| 3 | `audit-nav` | header trang hero không ẩn/hiện đúng ngưỡng; trượt không cùng nhau; menu không bẫy focus/`inert`; nút ☰ không đồng bộ lớp menu | menu mở nhưng `main` không `inert` |
| 4 | `audit-search` | thiếu ARIA combobox, Esc không trả focus, `↑↓` không đổi `aria-activedescendant` | `div` thay `dialog` |
| 5 | `audit-404` | không trả 404, thiếu noindex, không có đường đi tiếp | 404 chỉ có một câu |
| 6 | `check-theme-assets` | thiếu cặp `theme-color`/favicon/ảnh tối; dùng `filter: invert` | ảnh tối thiếu |
| 7 | `audit-visual` (có) | header không phải thanh tràn ngang/không có đường chân; menu điện thoại không toàn màn hình, nút đóng lệch chỗ; bảng menu không bo/không tách nền | đã có ca đúng/sai |
