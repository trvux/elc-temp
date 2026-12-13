# Cơ chế học được từ Rex (đo 2026-12-07, bổ sung 2026-12-08)
**Quyết định dùng kết quả này: `adr/0012-theo-rex.md`. Luật rút ra (hằng số, header, menu, tìm kiếm, hover, 404, sáng/tối): `rules/interaction-motion.md`.** Tài liệu này là bằng chứng đo, không phải luật.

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

**Không chép (đã từng chép nhầm, đã sửa; từ 2026-12-08 chỉ còn áp cho tài sản và nội dung, xem ADR-0012):** chia hero ô chữ + ô gradient + ô thiết bị, cửa sổ phần mềm + dock + điện thoại, cặp nút đặc/xám + hàng biểu tượng, hạt phim và gradient làm bản sắc.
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

## Đo lần 2: cả 8 trang, 7 cỡ màn (2026-12-08)
Phạm vi: `/rex`, `/rex/download`, `/rex/docs/what-is-rex`, `/rex/changelog`, `/updates/rex-available-to-everyone`, `/`, `/privacy`, `/vision`. Cỡ màn 360, 390, 768, 1024, 1280, 1536, 1920 (sáng; tối ở 390 và 1280). Đã xem ảnh chụp, đã dò computed style, `@media`, `@keyframes`, hover, trạng thái khi cuộn. Ảnh và JSON thô ở scratchpad phiên làm việc, không đưa vào repo. **Vẫn là nghiên cứu cơ chế, không phải đặc tả để chép** (`PRINCIPLES.md` mục 1).

### 1. Header: KHÔNG phải viên thuốc (đính chính điều đã nói trước đó)
- Trên `/rex`: thanh **tràn hết chiều ngang** (0,0,1280,54), nền xám trong mờ, không bo góc, không viền. Logo + liên kết **trượt xuống từ trên (translateY -56 → 0, 0,32s, `cubic-bezier(.32,.72,0,1)`) chỉ khi cuộn qua màn đầu** (class `shown` thêm ở khoảng 800px). Ở đầu trang không có header: màn đầu là bố cục ô.
- Trang `/rex/changelog` và docs: header **luôn hiện**, không nền, chỉ khi cuộn mới mờ.
- Điện thoại (≤ 56rem): thanh trên cùng 54px (logo trái, nút menu phải, 40x40, bo 999). Mở menu = **một lớp toàn màn hình cố định** (nền paper, `position: fixed`, 390x844) trượt từ phải, liên kết cỡ 22px màu muted xếp dọc, nút đổi thành dấu X (hai thanh SVG xoay, aria-expanded + aria-controls). Trang changelog: nút menu thành **nút tròn nổi** (nền paper, viền ink 8%, bóng 2 lớp) khi cuộn.
- Liên kết: chữ 15px, hover đổi `color 0.1s`; nút Download = viên 999 nền ink chữ paper, `opacity .15s` khi hover.
- **Hệ quả cho ELC:** pill kính mờ của `SiteHeader` là **lựa chọn của mình, không phải của Rex**. Cái học được là (a) header có thể ẩn ở màn đầu rồi trượt vào, (b) menu điện thoại toàn màn chứ không phải tấm bên cạnh, (c) nút menu là một nút duy nhất đổi hình thành X. Chọn theo ELC: chủ dự án đã chốt pill + dính trên máy tính; chưa chốt có ẩn ở màn đầu hay không.

### 2. Bố cục: lưới ô, một biến hình học
- Trang chủ Rex: các **ô (pane)** bo 14px, khe 6px, **không có lề ngoài ở rìa** (ô sát mép 6px), không có khung chứa `max-width`. Mỗi ô một thông điệp, nền ô xám nhạt (`#f2f2f1`) hoặc tối (`#191b17`, `#070708`) hoặc ảnh gradient.
- Cột: 1280 → `392px 870px` (ô chữ hẹp + ô ảnh rộng), 1920 → `480 1422`, 1024 → `392 614`, ≤ 768 → **một cột** (`756px`, `378px` ở 390). Ô cặp (`pair-card`) 2 cột ở ≥ 1024, xếp dọc ở ≤ 768.
- Đệm trong ô: 64–88px (máy tính), 51–61px (1024), 40px 24px (≤ 768). Khoảng cách giữa khối trong ô 24px (điện thoại), 40px (768).
- Chiều cao ô: `min-height` theo **chiều cao cửa sổ** (788 ở 800, 1068 ở 1080), `container-type: inline-size` để ô tự đổi bố cục theo bề rộng ô chứ không theo cửa sổ (`@container (width < 40rem)`, `< 74.25rem`, `< 97.5rem`).
- Trang trích dẫn: `/updates`, `/vision`: **một cột chữ, rộng ~760px, căn trái**, nền paper phẳng, không ô. `/rex/download`: lưới ô bảng (nhãn 1 ô + 3 ô lựa chọn) cùng bo 14px.
- Docs (`≥ 46rem`): sidebar trái cố định 3 nhóm nhỏ chữ muted + nội dung 575px; điện thoại: sidebar thành menu.
- Changelog: cột ngày (mono, hoa, tracking rộng, muted) ở trái, nội dung ở phải, bộ lọc nền tảng là **liên kết `?platform=`** (không JS), `<ol><li id="ios-1.0.1"><time datetime>`, mỗi bản có neo `#id`. Điện thoại: ngày nằm trên tiêu đề.

### 3. Chữ
- Một họ: **Suisse Intl** (trả phí; ELC dùng Geist, không bê cái khác). Mono: JetBrains Mono cho ngày, mã.
- Hầu hết trọng lượng **400**; nhãn/tiêu đề trang bài 500; mục nhỏ docs 300. Phân cấp bằng **hai tông** (ink + muted) và cỡ chữ, không bằng đậm.
- Cỡ chữ **chảy theo cửa sổ có chặn hai đầu** (`min(calc(.3 * 1.2vw + 1rem), 1.54rem)` cho thân bài; h1 `max(…, min(calc(1.25 * 1.2vw + .5rem), 2.75rem))`). Letter-spacing âm theo cỡ (-0,01em thân, -0,02em tiêu đề). Dòng 1,3em thân, 1,15em tiêu đề.
- Hero h1: "Meet Rex." ink + dòng sau muted (hai tông trong cùng một thẻ). Trang `/download` h1 55,68px.
- `meta text-scale: scale`, `theme-color` khớp màu nền. Trang docs có `(forced-colors: active)` và `(hover: none)` riêng.

### 4. Chuyển động (đo được)
- Hover: chỉ đổi **màu hoặc độ mờ trong 0,1–0,15s**; nút phụ "Docs" trượt `translateX(9px → 0)` 0,32s với đường cong lò xo; nền nút phụ ink 5% → 9%.
- Tab/pill nền tảng (Mac, Windows...): nền đảo `ink/paper`; **vạch chọn trượt theo `linear(...)` 0,292s** (đường cong lò xo, 40 điểm), thuộc `left, width`.
- Cuộn: ảnh hero có **`animation-timeline: scroll()`** ở trang vision (thanh cuộn tuỳ biến `field-scrollbar` theo cuộn gốc), docs (`tab-scroll-fade-*` mờ mép hai đầu hàng tab cuộn ngang), sidebar `scroll(self)`.
- Chuyển trang: `fade-active-in-place` (view transition nhẹ). Ảnh/ clip nền có nút ⏸ vì **tự chạy** (WCAG 2.2.2); `prefers-reduced-motion: reduce` có nhánh riêng ở 6 trong 8 trang.
- Hero nền: `band`, `grain` (hạt phim), gradient mềm: là **hình trang trí của Rex**, ELC không chép (mục "Không chép").

### 5. Responsive: bản đồ ngưỡng
`30rem`(480) · `36rem` · `40rem`(640, kèm `(pointer: coarse)`) · `48rem`(768) · **`56rem`(896, ngưỡng chính: đổi header + lưới)** · `64rem`(1024) · `80rem`(1280) · `96rem`(1536) · `120rem`(1920). Có cả điều kiện theo **chiều cao** (`height >= 36rem`, `>= 1006px`, `>= 1298px`) để hero không bị cắt trên cửa sổ thấp/cao. Có `(hover: hover)` bọc mọi hover (không có hover giả trên cảm ứng), `(scripting: none)`, `print`.

**Đo thêm 2026-12-13 (iframe /rex ở 23 độ rộng, cao 600/800/1000), hero và hàng đôi:** một cột đến 890, hai cột từ 900 (≈56rem), ba pane từ 1200 (75rem; ở 900 đến 1199 "cột 3" là panel Vite/Vercel nằm trong pane giữa), cột trái 392px rồi 25% từ ≈1568px, giữa : phải = 1,95 : 1. Hero cao `min(100svh − 12px, max(672px, 62,5vw))`; intro cao `max(100svh − 12px, nội dung)` với ảnh nền cố định 544px; hàng đôi cao `max(100svh − 12px, nội dung)`. Dùng làm token ở ADR-0019.

### 6. Ngữ nghĩa, SEO, GEO (rất đáng học)
- `og:image` 2400x1260 có `alt` mô tả đầy đủ; `og:locale`, `twitter:card=summary_large_image`, `theme-color`; `lang` đặt đúng; ảnh sản phẩm có `alt` tả đúng nội dung ("Rex, with Claude Code, Vite and a deploy in three panes").
- Changelog: `<ol>` + `<li id>` + `<article>` + `<h2><a href="#id">` + `<time datetime>` + `<nav aria-label="Platforms">` + `aria-current="page"` trên bộ lọc.
- Nội dung trả lời thẳng ("Rex is free, forever."), câu ngắn, tiêu đề là mệnh đề đầy đủ: tốt cho cả người đọc và máy.

### 7. Cái ELC nên học (cơ chế), cái KHÔNG chép
Học: (1) một biến hình học 14px + bo đồng tâm; (2) lưới ô một cột ≤ 768, nhiều cột từ 1024, `container-type` cho ô; (3) hover chỉ khi `(hover: hover)`; (4) menu điện thoại toàn màn, một nút đổi hình; (5) cỡ chữ chảy có chặn; (6) trang bài viết một cột ~760px; (7) lọc bằng liên kết `?param=` (không JS, chia sẻ được); (8) `alt` và `og` đầy đủ; (9) nút ⏸ cho mọi thứ tự chạy; (10) vạch chọn trượt bằng `left, width` có `linear()`.
Không chép: gradient/hạt phim làm bản sắc, ảnh máy mô phỏng, "Meet X." làm tiêu đề, ô sát mép 6px (ELC có nhiều trang dày dữ liệu: cần lề an toàn), ẩn header ở màn đầu (ELC cần số điện thoại và tìm kiếm luôn trong tầm tay; chờ chủ dự án chốt).
Chưa đo được: trang `/rex/changelog` dài 173.000px (2.363 mục) nên chỉ chụp từng đoạn và đọc cấu trúc; chưa đo hover trên trang docs; chưa đo hành vi kéo-thả/tab thật vì không có tài khoản.

## Đo lần 3: trải nghiệm thật trong Helium (2026-12-08)
Làm bằng cửa sổ Helium thật, chuột và bàn phím thật (không chỉ chụp): bấm tab, bấm accordion, ⌘K, Esc, Tab, bánh xe cuộn, lọc, neo, thử URL sai. Nền tối (hệ thống đang ở chế độ tối).

### 404 (đã thử 5 URL sai)
- Trả **HTTP 404 thật**, `<title>404 — Superlogical</title>`, `<meta name="robots" content="noindex">`. `/changlog`, `/rex/khong-co`, `/updates/xyz` cùng một trang.
- Hình: **một canvas gradient (tím → hồng → cam → xanh rêu) có hạt phim**, bo 14px sát mép 12px; ba ký tự "4 0 4" là SVG `<g>` **tự rơi và xoay rồi dồn vào góc dưới phải** (mô phỏng vật lý; ban đầu đứng ở giữa, nghỉ ở góc). Chuột không tác động. Một câu duy nhất ở góc trên phải: "Sorry, this page doesn't exist."
- Điện thoại: chỉ thấy một chữ "4" lớn (các chữ còn lại rơi ra ngoài khung).
- **Điểm yếu, ELC không chép:** không có liên kết nào, không header, không nút về trang chủ, toàn bộ phần nghệ thuật `aria-hidden`; Tab không có gì để focus (đã thử: focus ở BODY). Khách lạc đường chỉ còn nút Back. ELC cần: câu trả lời thẳng, ô tìm model, 3–4 đường vào (Sản phẩm, Liên hệ, Trang chủ).
- `/rex/docs/khong-co`: 404 **nằm trong khung docs** (giữ nguyên sidebar và ô tìm), chữ "404 Not found" nhỏ; tiêu đề trang trống. Tốt ở chỗ không đẩy người dùng ra khỏi ngữ cảnh.
- `/rex/changelog?platform=amiga` (giá trị sai): **không lỗi**, rơi về "All".

### Tương tác trang Rex
- Hero: bốn tab trong cửa sổ mô phỏng là `role="tab"` thật (`aria-selected`), bấm thì đổi nội dung terminal và chuyển nền ô (xanh dương ở tab 2). Dock, thiết bị mô phỏng chỉ trang trí.
- Accordion "A terminal your agents and scripts can drive": bấm một dòng thì dòng đó mở ra kèm ô mã, **và terminal bên phải chạy minh hoạ đúng lệnh đó** (gõ `rex wait t...` từng chữ, con trỏ nhấp nháy). Dòng đang mở sáng (ink), dòng còn lại muted. Mỗi dòng là `aria-expanded`. Đây là cơ chế đáng học nhất: **danh sách chữ điều khiển một minh hoạ**, không cần ảnh tĩnh.
- Tab nền tảng Mac / Windows / iPhone & iPad: `role="tab"`, đổi nội dung cột phải.
- Header hiện dần khi cuộn qua hero (đúng như đo lần 2); ở nền tối có đường chân mảnh dưới thanh, chữ ink.
- Footer: logo Superlogical + một đường kẻ ngang kéo dài + 4 liên kết mono + © (mono, chữ nhỏ). Trên cùng là dải "Download your favorite new terminal" (logo + một câu + hai nút), mỗi trang kết bằng một lời kêu gọi duy nhất.
- **Vòng focus ở trang marketing là mặc định của trình duyệt** (`outline: rgb(153,200,255) auto 1px`), KHÔNG phải màu `#873ac2/#c989fe` đo ở docs. Đính chính cho mục "Đính chính" phía trên: màu focus riêng chỉ có trong docs. ELC không học điểm này (giữ vòng focus riêng cho mọi trang).

### Docs (⌘K, sidebar, điện thoại)
- ⌘K mở **hộp thoại tìm kiếm** (`<dialog>`) ở giữa trên cùng: ô nhập lớn có kính lúp + nhãn `esc` bên phải; kết quả **nhóm theo trang** (nhãn nhóm nhỏ muted, tiêu đề, trích đoạn có chữ khớp được tô nền cam nhạt), mục đang chọn nền nâu nhạt kèm biểu tượng ↵. Mũi tên lên/xuống di chuyển; Esc đóng và **trả focus về nút Search ⌘K**.
- Sidebar đóng băng: nhóm "Features/Customize/Automate" chữ muted nhỏ, mục đang xem sáng, **mục con của trang hiện tại thụt vào với đường nối** (What Rex Does, The Server...). Cuối sidebar có mờ mép (`scroll(self)`).
- Chuyển trang docs: **328ms** (điều hướng phía khách, không tải lại).
- Tiêu đề h2 có **biểu tượng neo xuất hiện khi rê chuột**.
- Điện thoại: nút ☰ mở **lớp menu toàn màn** gồm logo + X, ô Search, cây mục lục đầy đủ (cỡ chữ lớn hơn, mục con có đường nối). Cùng cơ chế với menu trang Rex (nút đổi thành X, `aria-expanded`).

### Vision, Privacy, Updates, Changelog
- Vision: màn đầu hai cột: trái chữ, phải **một khối gradient cao nguyên (pane) bo 14px**; dòng "We are building the multiplexer for **all work.**" có **cụm cuối đổi liên tục** (local development, remote access, coding agents, production applications...) bằng một cột chữ cuộn mờ dần hai đầu quanh dòng chính; từ đang chọn màu cam. Thanh cuộn riêng `field-scrollbar` theo cuộn trang.
- Privacy: **toàn trang chữ mono (JetBrains Mono) 15px**, cột hẹp ~540px, đậm cho tiêu đề; mục lục là danh sách liên kết `#neo` (14 liên kết), bấm thì cuộn tới đúng mục và đổi `location.hash`. Không header, không nav; chỉ logo Superlogical trái trên. Pháp lý có giọng riêng: đơn sắc, khô.
- Updates: danh sách bài, mỗi bài có **"Previous article"**; bài có nút App Store, Get Rex Server, Download.
- Changelog: lọc là liên kết `?platform=mac`, đổi trong ~0,9s, ra 40 bản Mac; neo `#mac-1.0.1-preview.1` đúng id.

### Tổng kết cho ELC (những thứ chỉ thấy khi dùng thật)
1. **Một nút/ một cơ chế dùng lại ở mọi nơi**: menu Rex, menu docs cùng cách mở (lớp toàn màn, X).
2. **Danh sách điều khiển minh hoạ** (accordion → terminal chạy lệnh): ELC dùng được cho "chọn công suất → hiện bản vẽ/dàn máy tương ứng".
3. **Hộp tìm kiếm là `<dialog>`** có nhóm, tô khớp, ↵, Esc trả focus: là mẫu cho ô tìm mã model của ELC.
4. **Mỗi trang kết bằng một lời kêu gọi duy nhất**.
5. **Trang lỗi nên đẹp nhưng ELC phải có đường đi tiếp** (Rex bỏ mặc người dùng).
6. Trang pháp lý khác hẳn trang tiếp thị (mono, đơn sắc): tách "giọng" theo loại trang.

## Đo lần 4: chế độ tối, mọi trang (2026-12-08)
Cách làm: Helium thật, giả lập `prefers-color-scheme` (Rex **không có nút đổi sáng/tối** ở trang nào; chỉ theo hệ thống). Đã chụp 10 trang x máy tính (cuộn bằng bánh xe, tối đa 7 khung) + điện thoại. Chế độ sáng do chủ dự án tự xem. Các số dưới đây là của chế độ tối, chỗ nào có so với sáng thì ghi rõ.

### Token và cách chọn bề mặt
- Nền `#10120f`, ink `#ececea`, muted `#737b6f` (sáng: `#f5f5f4`, `#181d16`, `#b3b3b3`). Đường kẻ = ink ~14% (`#ececea24`).
- Ô (pane) tối: `#191b17` (capsules) và `#070708` (ô giới thiệu gần như đen); ô thường nhỉnh hơn nền một bậc (~`#1a1c19`), **không có viền, không bóng**: tách ô chỉ bằng khe 6px và chênh sáng nhỏ.
- `theme-color` hai giá trị theo `media=(prefers-color-scheme)`: `#f5f5f4` / `#10120f`; favicon cũng có cặp `media` (16 và 32). Docs có favicon và apple-touch-icon riêng.
- Vùng chọn chữ: tối = nền ink + chữ paper (đảo); docs tô **cam nhạt** (nhấn của docs).
- Liên kết: docs gạch chân muted `#737b6f` (sáng `#b3b3b3`), 3px; `/updates` gạch chân ink 35%, 4px; privacy gạch chân đặc (ink 100%). Chữ luôn ink. Mỗi loại trang chọn độ đậm gạch chân khác nhau theo mức dày của chữ.

### Ảnh: bản riêng, không đảo màu bằng CSS
Mọi ảnh có nền hoặc màn hình có **tệp riêng cho tối**: `wallpaper-dark.webp`, `hero-window-dark.avif`, `HeroPhoneLiveDark@2x.webp`, `ScreenshotMacDark.webp`, `ScreenshotWindowsDark.webp`, `MacBookDark.webp`, `iPhoneDuoDark.webp`, `iPadDark.webp`, `HeroiPhoneDark@2x.webp`, `wallpaper-smooth-dark.webp` (trang chủ). Không có `filter: invert`. Biểu tượng SVG dùng `currentColor`.
Hệ quả cho ELC: ảnh sản phẩm nền trắng sẽ chói trên nền tối; cần ảnh cắt nền hoặc đặt trong ô sáng, không đảo màu.

### Từng trang, ở chế độ tối
- `/rex`: ô tiêu đề ink + dòng sau muted; nút Download **đảo** (nền ink, chữ paper); hero là ảnh gradient xanh-tím-cam tối hơn; khối "agents" nền `#191b17` có lưới chấm mờ ở bên phải (trang trí, ~ink 8%); accordion dòng đang mở sáng ink, còn lại muted; bốn biểu tượng tính năng nét mảnh (stroke 1,5) chữ nhỏ muted.
- `/rex/download`: lưới ô; **nhãn cột trái** (Apps, Mobile, Server only) chữ muted, không viền; ô lựa chọn có biểu tượng + tên + yêu cầu (muted) + hành động `Download ↓` (ink, mũi tên là một phần chữ); huy hiệu "Alpha", "Coming soon" là viên bo 999 viền mảnh. Hàng cuối chia theo kiến trúc `x86-64 ↓  ARM64 ↓` + `Guide ↗`.
- Docs: khối mã `#191b17` bo 8px, có nút sao chép góc trên phải, tiền tố `$` muted, lệnh cam, cờ tím nhạt; chip mã nội tuyến (`ARGS`) nền ink 8%; sidebar có cây mục con **thụt vào với đường nối**, mục cuối mờ dần mép (mask), "Log in" ghim đáy.
- `/updates/...`: một cột ~620px; ảnh nền gradient (xanh-tím) ở ô bo 14px; tiêu đề nhỏ mục là muted (`Two months in beta`), thân bài ink. Số liệu thật trong chữ ("just under 140,000 people") thay cho khẩu hiệu.
- Changelog: ngày mono hoa muted cột trái; bộ lọc là viên bo 999 viền mảnh (đang chọn: nền ink, chữ paper); gạch đầu dòng là dấu "–" muted; chữ thân muted (không ink), tiêu đề bản ink.
- Trang chủ: hai ô gradient + ô nền paper; nút "Learn more" đảo; footer một dòng mono.
- Vision/Privacy: chữ ink trên nền phẳng, privacy mono; Vision có khối gradient dọc bo 14px bên phải (cố định khi cuộn).
- 404: giống nhau ở sáng và tối (gradient riêng, chữ trắng).

### Điện thoại (tối)
Ô một cột, đệm 24px, khe 6px; thanh trên chỉ logo + nút menu; mọi liên kết hành động ≥ 44px chiều cao chạm; accordion cùng cơ chế. Lề trái phải 24px với chữ, 6px với ô.

### Điều ELC rút ra cho chế độ tối
1. Ô tối **chênh một bậc sáng, không viền, không bóng**; ELC đã dùng `Pane` + `--card` nên cùng hướng, nhưng đừng thêm viền cho tách ô.
2. **Hai bộ ảnh** (sáng/tối) cho ảnh có nền; ảnh sản phẩm ELC cần quy ước: ảnh cắt nền đặt trong ô, không đảo.
3. `theme-color` hai giá trị + favicon theo `media`: ELC chưa làm; ghi vào GAPS.
4. Vùng chọn chữ có màu riêng theo chế độ.
5. Mức đậm của gạch chân liên kết điều chỉnh theo loại trang (dày chữ, nền), nhưng **màu chữ luôn là ink**.

## Đo lần 5: chế độ sáng và so sánh sáng/tối (2026-12-08)
Cùng lần chạy Helium thật, giả lập `prefers-color-scheme: light`, 10 trang. Chỉ ghi những gì **khác** với tối hoặc chỉ thấy khi đặt cạnh nhau.

### Sáng
- Nền `#f5f5f4`, ink `#181d16`, muted `#b3b3b3`; ô thường `#f2f2f1` (chênh nền **rất nhẹ**, không viền); thân changelog và docs chữ muted đậm (~`#6f726c`, không phải `#b3b3b3`) để đọc được, `#b3b3b3` chỉ dùng cho nhãn phụ (ngày, nhãn nhóm).
- **Khối "agents" và ô giới thiệu vẫn TỐI trong chế độ sáng** (nền `#191b17`/`#070708`, chữ sáng). Đây là cơ chế `.inverse`: một ô đảo màu làm điểm nhấn giữa trang sáng; nút bên trong cũng đảo (viên xám đậm). Không phải lỗi; ELC đã có `.inverse` trong tokens nên khớp.
- Header (sau khi cuộn): xám mờ dày hơn ở sáng (thấy rõ phần nội dung mờ phía sau, dải nền ~`#c9c9c8`), nút Download nền ink chữ paper; ở tối thanh gần đen với đường chân mảnh.
- Docs sáng: khối mã là **thẻ trắng có viền mảnh 1px** (bo 8px); ở tối là nền `#191b17` không viền. Ô Search của sidebar có viền mảnh ở cả hai. Chip mã nội tuyến nền ink 6%.
- Changelog sáng: viên lọc đang chọn nền ink chữ paper; các viên còn lại **viền mảnh ink ~15%** (tối: viền sáng 15%).
- Privacy sáng: nền `#f4f4f3`, mono 15px, gạch chân đặc; mục lục dấu "*" muted.
- Logo: header trang Rex dùng **mark đơn sắc** (đen ở sáng, trắng ở tối); trang changelog dùng icon ứng dụng màu ở cả hai chế độ.

### So sánh: cái gì đổi, cái gì không
| Thành phần | Sáng | Tối |
|---|---|---|
| Nền / ink / muted | `#f5f5f4` / `#181d16` / `#b3b3b3` | `#10120f` / `#ececea` / `#737b6f` |
| Ô thường | chênh nhẹ, không viền | chênh nhẹ, không viền |
| Khối mã docs | trắng + viền mảnh | `#191b17`, không viền |
| Ô đảo | tối giữa trang sáng | (vẫn tối, nên không thấy khác biệt) |
| Ảnh hero, thiết bị | bản `*-light`/không hậu tố | bản `*-dark` |
| Vòng focus docs | `#873ac2` | `#c989fe` |
| Nút chính | nền ink, chữ paper | nền ink (sáng), chữ paper (tối) |
| Gạch chân docs | `#b3b3b3` | `#737b6f` |
| Chọn chữ | ink / paper | ink / paper (docs: cam nhạt) |
| Bố cục, cỡ chữ, bo góc, khoảng cách, chuyển động | **giống hệt** | **giống hệt** |

**Kết luận:** sáng và tối của Rex chỉ khác ở **màu và tệp ảnh**; mọi số đo hình học và chuyển động dùng chung một bộ. Mỗi màu là một cặp token, không có chỗ nào viết riêng một giá trị cho một chế độ trong thành phần. ELC đang làm đúng thế (token trên `:root/.dark`). Việc còn thiếu ở ELC theo Rex: `theme-color`/favicon theo chế độ, ảnh hai bản, vùng chọn chữ, khối `.inverse` có nút đảo đã chuẩn bị sẵn.

## Đo lần 6: hành động và chuyển động theo từng khung hình (2026-12-08)
Cách đo: Helium thật, lấy mẫu `getComputedStyle` liên tục (~16–25ms một mẫu) trong lúc bấm/cuộn/gõ thật. `requestAnimationFrame` bị trình duyệt giảm tốc khi cửa sổ không focus nên không dùng. Số liệu là thật, không suy từ CSS. Chỗ nào chỉ đọc CSS mà chưa đo khung hình thì ghi rõ.

### Menu điện thoại (390px), đo từng khung
- Mở: lớp menu `translateX(390 → 0)`. Quãng đã đi: 19% ở 53ms, 57% ở 86ms, 83% ở 119ms, 93% ở 169ms, 99% ở 253ms, dừng ở ~340ms. Đường cong `cubic-bezier(.32,.72,0,1)` 0,32s (đã khớp với `transition` đọc được).
- Đóng: **cùng đường cong, chiều ngược lại** (6% ở 30ms, 39% ở 64ms, 75% ở 97ms, 88% ở 131ms, hết ở ~340ms); sau đó `visibility: hidden` bật lại sau 0,32s.
- Nút: hai thanh xoay thành X **đồng bộ từng khung với lớp menu** (cùng curve, cùng 0,32s), nên nút và menu như một chuyển động. Nút đứng yên tại chỗ.
- Trang phía sau **không dịch, không mờ, không đổi** (`transform: none`, opacity 1): menu phủ lên trên.
- Esc đóng menu (aria-expanded → false). Sau khi mở, **focus vẫn ở nút**, `main` và `footer` **không bị `inert`**: người dùng bàn phím vẫn Tab ra phía sau menu. Chạm vào liên kết trong menu thì điều hướng và menu đóng. (Điểm yếu khả dụng, ELC không chép: phải bẫy focus.)

### Header trượt vào khi cuộn (máy tính)
- Ngưỡng: class `shown` được thêm khi cuộn qua hero (đo giữa 400 và 800px); cuộn ngược về đầu trang thì bỏ.
- Vào: `translateY(-56 → 0)`, ~270ms, ease-out mạnh (còn 14px ở 50ms đầu của đoạn, 5px ở ~100ms, 1px ở ~170ms). Ra: cùng curve, chiều ngược, ~260ms. Logo và liên kết trượt **cùng nhau**, không so le. Không đổi opacity, nền, bóng trong lúc trượt.

### Accordion "agents" (máy tính)
- Panel mở: chiều cao `3 → 76px` trong ~390ms theo ease-out (63px ở 147ms, 70px ở 204ms, 76px ở 389ms); opacity giữ 1 (không mờ dần). Dòng đang mở sáng ink ngay lập tức (không chuyển màu theo thời gian đo được); chevron xoay (không bắt được bằng `transform` của thẻ svg, có thể xoay ở thẻ con).
- Bấm dòng này thì dòng đang mở khác đóng; terminal bên phải đổi nội dung theo dòng (đã xem bằng ảnh ở lần 3; lần này không đo được chữ đang gõ vì phần tử không chọn trúng).

### ⌘K: nút Search **bung ra thành hộp tìm kiếm** (View Transition)
- Từ CSS: `::view-transition-group(search)` `border-radius: 1.5rem; animation-duration: .28s; timing-function: cubic-bezier(.2,.9,.3,1); overflow: clip`; `old/new(search)` `object-fit: none; object-position: left top; block-size: 100%`. Nghĩa là **cái nút Search ở sidebar biến hình (giãn ra) thành hộp thoại**, không phải một hộp mới hiện ra. Đo: sau 125ms hộp đã ở đúng kích thước 512x96; cuối cùng cao tới 576 (`max-height: min(36rem, 76vh)`); khi xoá hết chữ thì thu về 96 (hàng nhập), khi Esc thì về 0 trong ~100ms.
- Hộp: nền `var(--panel)`, `--shadow-search`, bo **24px (1.5rem)**, `transition: box-shadow .22s ease-out`; backdrop `rgba(24,29,22,.16)` (sáng) / `rgba(0,0,0,.45)` (tối, đo được), không blur.
- ARIA đúng chuẩn combobox: `<input role="combobox" aria-expanded aria-controls="search-results" aria-activedescendant="search-result-0">`, `<div role="listbox">`, mỗi nhóm `role="group" aria-labelledby`, nút `esc` là `<button aria-label="Close search">`; input 22px, `caret-accent`. Mở: focus ở input, `dialog:modal`.
- Chưa đo: khung hình của chính animation giãn (bị View Transition vẽ ngoài DOM, `getComputedStyle` không thấy).

### Hover, đã đo (150ms trở xuống)
| Phần tử | Thay đổi | Thời lượng |
|---|---|---|
| Nút Download (header) | opacity 1 → 0,82 | 0,15s ease |
| Nút Docs (hero) | nền ink 5% → 9%; trượt `translateX` | 0,32s curve lò xo + 0,15s |
| Rex CLI / Rex Scripting | nền 5% → 9% | 0,15s |
| Biểu tượng nền tảng | màu 60% → 100% (cả chữ, viền, gạch) | 0,15s |
| Viên lọc changelog | nền 0 → 5%, chữ muted → ink | 0,15s |
| Footer liên kết | gạch chân hiện (không đổi màu) | tức thì |
| Tiêu đề bản changelog | gạch chân hiện | tức thì |
| Sidebar docs | chữ 62% → 100% (cả liên kết con) | 0,1s |
| Liên kết trong bài (docs) | màu gạch chân muted → ink | 0,1s |
| Nút sao chép mã | muted → ink | 0,1s |
| **Biểu tượng neo tiêu đề** | opacity 0 → 1 và muted → ink | 0,1s |
| Download/App Store (trang tải) | nền ink 7% | tức thì |
| Ô (card) tải xuống, tab hero | **không đổi** (ô không phản ứng với chuột) | — |
- Con trỏ: `pointer` cho mọi thứ bấm được; ô và nhãn là `default`.
- Quy tắc ngầm: **hover chỉ làm một việc** (đổi màu, hoặc nền 5–9%, hoặc gạch chân, hoặc opacity), không kết hợp, không dịch chuyển, trừ nút Docs. Thời lượng chỉ 0,1 / 0,15s; mọi thứ khác dùng 0,28–0,32s.
- Header: liên kết văn bản **không đổi gì** khi rê chuột ở phép đo của tôi (chỉ nút Download mờ 18%); chưa chắc, có thể có đổi nhỏ trên phần tử con mà tôi không đo.

### 404 rơi (đo vị trí từng ký tự)
- Ba ký tự `<g>` trong một SVG, vị trí do canvas/JS điều khiển (không phải CSS), **thả lần lượt cách nhau ~550ms**: "4" đầu bắt đầu ở y=-269, rơi **nhanh dần** (≈34px → 50 → 68 → 100px mỗi 100ms) chạm đáy khoảng 620ms ở y≈630, nảy nhẹ (630 → 635 → 634 → 631) và xoay thêm (cos 1,0 → 0,87, ~30°) rồi nằm. "0" thả ở ~780ms, "4" cuối ở ~1360ms; ba ký tự nghỉ chồng lên nhau ở góc dưới phải.
- Nhịp rơi, nảy và xoay là mô phỏng vật lý đơn giản (gia tốc + va chạm), không phải keyframe.

### Chưa đo được (nói thẳng)
- Vạch chọn nền tảng (`.pitch`, `left, width 0,292s linear(…)`) và đổi tab hero: bộ đo không lấy được khung vì lệnh bấm không đổi trạng thái lúc đó. Có CSS (đã ghi ở lần 2) nhưng chưa có số theo từng khung.
- Hiệu ứng vào khung nhìn khi cuộn (mờ/trồi 12px/so le 40ms) chưa chụp lại ở lần này.
- Chuyển trang (view transition giữa trang) chưa đo; chỉ biết có `fade-active-in-place`.
