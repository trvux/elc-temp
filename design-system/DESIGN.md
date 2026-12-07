# DESIGN: thiết kế frontend ELC (bản hiện hành)

Cập nhật 2026-12-07. Đây là bản hiện hành và là một phần của nguồn sự thật (xem `README.md`). Nhật ký quyết định: `history/`. Mã: `v2/`. Bản xem trước HTML (prototype cũ, không còn trong repo): `research/previews/` (chỉ tham khảo).

**Phạm vi khóa:** nền móng (token, luật, chốt chặn, component dùng chung) đã khóa v1. **Bố cục từng trang CHƯA khóa**: phải rút từ IA (`ia/`), không từ trang tham chiếu (`PRINCIPLES.md` mục 1).

Nhãn: **[mày]** chủ dự án đã chốt · **[đo]** đo từ nguồn thật · **[đề xuất]** Claude đặt, chưa duyệt · **[mở]** chưa có.

## 1. Vì sao và làm gì
UI hiện tại làm theo cảm tính nên không nhất quán; khách thấy khó dùng, admin làm việc khổ, code UI rối. Bỏ hết, dựng lại có hệ thống: định nghĩa ngôn ngữ thiết kế trước, trang chỉ là kết quả của ngôn ngữ đó. **[mày]**

Tiêu chí thẩm mỹ: "từng mảnh là nghệ thuật". **Cập nhật 2026-12-08 (ADR-0012, [mày]): làm giống Rex về cơ chế và cấu trúc, giữ tài sản và nội dung của ELC.** Số đo: `rules/interaction-motion.md`, `research/rex-mechanisms.md`.

## 2. Khách hàng và vai trò
- ELC là nhà thầu EPC điều hòa và thông gió, làm in-house từ tư vấn tới bàn giao. Không phải siêu thị điện máy. **[mày]**
- **Nhóm ưu tiên: người có dự án** (chủ đầu tư, đơn vị tư vấn thiết kế, bên mua thiết bị cho công trình). High-ticket, dòng tiền trung và dài hạn; dự án là nguồn doanh thu lớn nhất. Hộ gia đình mua một máy lẻ là nhóm phụ, vẫn cần lối đi nhanh tới sản phẩm và Zalo. **[mày]**
- Khách high-ticket là **người lạ** tìm thấy ELC qua Google, social, AI chat, quảng cáo (không phải giới thiệu). **[mày]**
- Bằng chứng: 72 lead trong 5 tháng, 71% qua Zalo, 3 lead có file qua site; AI chat đã đem 7 lead và là kênh đọc kỹ nhất (tương tác 83%); 22 ảnh chat cho thấy khách mở bằng một câu nhu cầu kèm bản vẽ và đòi báo giá nhanh; GSC: nhóm dự án 677 hiển thị, 0 click. **[đo]**
- Hệ quả: nhiệm vụ của site là **nhận đủ hồ sơ dự án nhanh** (hạng mục, vai trò, bản vẽ, địa chỉ) rồi chuyển sang Zalo, thay cho thuyết phục. **[đề xuất]**

## 3. Kiến trúc và cách đổi app
- App Next **mới tinh** ở thư mục `v2/` trong elc-temp, tạo bằng `bunx shadcn create` (Base UI, bun). App cũ chạy production tới lúc đổi. **[mày]**
- Public **và admin đổi cùng lúc**, sau lát R4. Không chạy hai app song song. **[mày]**
- Bản thử ở `v2.<domain>` có noindex và mật khẩu. **[đề xuất]**
- Giữ nguyên `proxy.ts` và `shared/lib/routing`; không đụng `app/` cũ trong khi routing bước 1.5/1.6 đang chạy. Luật routing trong `ELC/CLAUDE.md` không đổi. **[mày]**

## 4. Ngôn ngữ thiết kế (17 mục)
| # | Mục | Quyết định | Nhãn |
|---|---|---|---|
| 1 | Style shadcn | Điểm xuất phát `vega` (Base UI); **được sửa thẳng file component** (thay luật "không sửa file gốc"). Ngôn ngữ nằm ở token, file component chỉ lệch ~18 dòng | [mày] + [đo] |
| 2 | Màu | **4 biến gốc** (paper, ink, muted-ink, brand); mọi token shadcn là `color-mix` từ 4 biến này. Bỏ xanh/vàng logo. Brand:  **đã chốt 2026-12-07 "theo như bên Rex"**: giao diện đơn sắc; token focus tím riêng `#873ac2`/`#c989fe`; periwinkle đã bỏ | cơ chế [đo]; màu brand **[đề xuất, chưa duyệt]** |
| 3 | Sáng/tối | Theo `prefers-color-scheme`, có nút đổi tay; nền trang trắng, khối xám ấm xen khối đảo màu | [đo] |
| 4 | Font | **Geist + Geist Mono** (đã kiểm có subset tiếng Việt; loại Instrument Sans, Figtree, Funnel Sans vì thiếu) | [đo], Rex dùng Suisse Intl (có phí), ta lấy cảm hứng |
| 5 | Typography | 6 bậc 12/14/16/24/40/56px; chữ độ đậm 400 (nút 500); letter-spacing âm theo bậc (56px: -3,5%); **dòng cách ≥ 1,25 ở bậc lớn (ADR-0010) (dấu chồng tiếng Việt)**; **hai tông**; mono cho dữ liệu | [đo] + [mày] thích hai tông; dòng cách Proposed (ADR 0008); bỏ `type-*` |
| 6 | Khoảng cách | Lưới 4pt: 4/8/16/24/32/48/64; lề và khe giữa khối 8px | [đo] (Rex 6px) |
| 7 | Bo góc | **Một biến `--radius: 14px`**; thang shadcn cho 8,4 / 11,2 / 14; nút 999; **quy luật đồng tâm**: bo trong = bo ngoài − khoảng đệm | [đo] |
| 8 | Viền | 1px, màu = ink độ mờ 14% | [đo] |
| 9 | Bóng | Khối phẳng không bóng; **ba bậc nhiều lớp** `shadow-surface` / `shadow-lift` / `shadow-float`; viền có hướng sáng `edge`; mảnh `Surface` (ADR-0013) | [đo] + [mày] |
| 10 | Icon | **Lucide**, gỡ FontAwesome, Phosphor, Tabler | [mày] |
| 11 | Chuyển động | **Một bộ hằng số** (ADR-0012, `rules/interaction-motion.md` mục 1): 0,1 / 0,15 / 0,28 / 0,32 / 0,6s; đường cong `sheet` `.32,.72,0,1` (trượt), `morph` `.2,.9,.3,1` (biến hình), `reveal` `.22,1,.36,1` (vào khung nhìn), `spring` (vạch chọn); header, menu, tìm kiếm, hover, tab theo luật mục 2 đến 8; tắt khi giảm chuyển động | [đo] + [mày] |
| 12 | Breakpoint, lưới | Mốc chính **56rem (896px)** và 30rem; khối full / nửa / phần; mỗi khối một thông điệp | [đo] |
| 13 | Focus, trợ năng | Viền focus 2–3px màu brand; tương phản AA; vùng bấm tối thiểu 24px (WCAG 2.5.8), khuyến nghị 44px cảm ứng | [đề xuất] + đã kiểm |
| 14 | Trạng thái | Nút (hover/bấm/vô hiệu/focus) + `LoadingBlock`, `EmptyState`, `ErrorState`, `Busy`, `FieldMessage`, `StatusDot` | Proposed (ADR 0008); mất mạng/404/500 còn thiếu (GAPS) |
| 15 | Ảnh, minh họa | Nhân vật chính là bản vẽ + báo giá, tự diễn (ống gió tự vẽ ra); ảnh công trình thật chưa có; ảnh bắt buộc có alt + width + height | [đề xuất]; nội dung [mở] |
| 16 | z-index | Thang 0/10/20/40/50/60 theo vai trò (raised/header/overlay/dialog/toast) | Proposed (ADR 0008) |
| 17 | Giọng văn | 10 luật, xem mục 7 | [mày] duyệt |

## 5. Luật bắt buộc (CI chặn)
1. **HTML ngữ nghĩa đúng chuẩn cho SEO và GEO:** một `<h1>`; tiêu đề không nhảy cấp; `<header>`, `<nav aria-label>`, một `<main>`, `<footer>`; mỗi `<section>` có tên; danh sách dùng `ul/ol/li`; bảng dùng `table` + `caption` + `th scope`; hình dùng `figure/figcaption`; nút là `<button>`, chuyển trang là `<a href>`; form có `<label>`; skip link; `lang="vi"`. **[mày]**
2. **Kích thước, overflow:** không cuộn ngang ở 320/390/820/1440; không phần tử nào tràn khung; `min-w-0` cho con của grid/flex; `min-h` thay `h` cố định cho khối có chữ; bảng bọc `overflow-x-auto`; popup có `min-w` đủ chữ tiếng Việt; chữ bị cắt có chủ đích phải kèm `title`. **[mày]**
3. **Token là nguồn duy nhất:** cấm giá trị Tailwind tùy ý, màu viết thẳng, bộ icon ngoài Lucide, style cứng bằng px. **[mày]**
4. **Quy trình shadcn:** không dùng `--overwrite`; chạy `--dry-run` trước; file đã tùy biến khai báo trong `ui.lock.json` kèm lý do, đổi file mà không cập nhật thì CI đỏ.
5. **AC, TDD, ADR, CI** cho mọi việc. **[mày]**

Các chốt chặn đã viết và kiểm hai chiều (chạy đúng trên code sạch, bắt đúng trên code hỏng), nằm ở `v2/scripts/`:
`check-design.mjs` (lint thiết kế) · `check-reuse.mjs` (chống lặp, ép dùng patterns) · `check-ui-drift.mjs` (file shadcn lệch) · `audit.mjs` (ngữ nghĩa + kích thước + overflow, 4 độ rộng, thoát mã ≠ 0 khi lỗi) · `contrast-stage.mjs` (tương phản chữ trên gradient bằng điểm ảnh thật) · (perf: chưa có trong v2) (khung hình với CPU chậm) · (interact: chưa có trong v2).

## 6. Cơ chế học được và ranh giới sao chép
**Cập nhật 2026-12-08 (ADR-0012):** làm giống Rex về cơ chế và cấu trúc, cấm chép tài sản và nội dung; ELC cố ý khác Rex ở 9 chỗ (menu bẫy focus, 404 có đường đi tiếp, focus riêng, lưới 4pt, nút hành động luôn trong tầm tay, menu lớn chỉ ở Sản phẩm, tìm theo mã model, header trang nội dung luôn có kính, nhóm sản phẩm không có tham chiếu). Đoạn dưới là phần lịch sử của ADR-0006.

Học **cơ chế** từ Rex (khối cùng bo góc và khe, một công thức xuất hiện, bộ easing ít, bo góc đồng tâm, màu pha từ bốn biến gốc, hai tông chữ, sản phẩm thật làm nhân vật, kính chỉ ở lớp nổi). **Không** sao chép bố cục, hình ảnh, cách xếp hay thành phần đặc trưng. Bảng ranh giới và bài kiểm tra che logo: `PRINCIPLES.md` mục 1; ADR 0006. Bản thử đầu đã sao chép hero của Rex; đã thay bằng bố cục rút từ nhiệm vụ của ELC.

## 7. Giọng văn UI (đã duyệt)
1. Người dùng là "bạn"; ELC xưng "ELC". 2. Hai tông: câu chính một ý (~8 từ), câu sau là điều kiện/chi tiết. 3. Nút = động từ + đối tượng ("Gửi bản vẽ"). 4. Không chấm than, emoji; **không hứa thời hạn hay số liệu ELC chưa xác nhận**. 5. Số liệu có đơn vị đầy đủ, viết bằng mono. 6. Lỗi: chuyện gì xảy ra + việc làm tiếp. 7. Rỗng: nói đang trống + bước tiếp. 8. Đang tải: danh từ đang làm, tối đa 4 từ. 9. Dùng từ khách gõ ("máy lạnh", "máy cấp khí tươi"), tránh "EPC", "MV&AC". 10. Tiêu đề giao diện viết hoa chữ đầu câu.

## 8. Quy trình và quản lý
- GitHub: một **issue mẹ** "Redesign FE"; mọi task là sub-issue; việc phát sinh là sub-issue của task đang làm. Mỗi issue có AC dạng Given/When/Then. **[mày]**
- Branch `feat/N-ten-ngan`, PR nhỏ có `Closes #N` và `Part of #<epic>`; **agent review, đạt mới merge, chủ dự án bảo mới squash merge.** **[mày]**
- **Bảng User Story Map = GitHub Project** (hàng ngang là hoạt động của khách và admin, hàng dọc là lát), không tạo nguồn thứ hai ngoài #64. **[mày]**
- Điều phối bằng Rex: mỗi luồng một pane, tối đa 2–3 luồng. **[mày]**

## 9. Lát cắt
- **Ngang H0 nền:** `shadcn create`, token, CI và các chốt chặn ở mục 5.
- **Ngang H1 ngôn ngữ:** duyệt các mục còn mở ở mục 4.
- **Dọc R1** chuỗi nhận hồ sơ (trang vào, sản phẩm, chi tiết, gửi hồ sơ) · **R2** dịch vụ và dự án · **R3** tin tức, trang lẻ · **R4** admin. Đổi app một lần sau R4. **[đề xuất]**
- Mỗi trang đi đủ 6 tầng (bố cục chỉ được chốt ở tầng 3, sau IA và nội dung): IA → nội dung → wireframe (Figma, kit shadcn; tầng 1–3 cần mắt chủ dự án) → lấy dữ liệu → biến đổi → ViewModel (tầng 4–6 theo TDD).

## 9b. Tầng component (nguồn duy nhất cho hình dáng)
`components/ui` (primitive shadcn, đã tùy biến, có `ui.lock.json`) → `components/patterns` (Pane, TwoTone, Label, Row/ChoiceRow, StepList, QuoteTable, InView, SiteHeader/SkipLink/SiteFooter) → `components/features` (IntakeForm) → `app/` chỉ ghép. Luật và CI: `PRINCIPLES.md` mục 2, ADR 0005.

## 10. Kết quả kiểm chứng (v2)
Đúc ngôn ngữ ELC từ shadcn thật: được. Trang vào và trang admin (bảng 200 dòng, Select, Dialog, Dropdown, Checkbox, phân trang) đạt: 0 lỗi ngữ nghĩa và overflow ở 4 độ rộng; tương phản AA (kể cả chữ trên gradient+kính: 19 chữ, thấp nhất 4,54); khung hình 16,7ms (60fps) ở CPU chậm 6 lần. Đã bắt và sửa các lỗi thật: khối đảo màu không đảo, chữ phụ thiếu tương phản, menu hẹp bẻ dòng, màu đen cứng ở lớp phủ Dialog, liên kết điều hướng cao dưới 24px, lỗ hổng lint, `shadcn add` đòi ghi đè file đã sửa, dev server chặn hydrate qua `127.0.0.1`.

## 11. Chưa chốt hoặc chưa kiểm
Danh sách đầy đủ và cập nhật: `pending/DECISIONS.md` và `GAPS.md`. Dưới đây là bản chụp lúc viết.
**Cần chủ dự án:**
1. Màu brand periwinkle: duyệt hay đổi. Bỏ serif hoàn toàn: xác nhận.
2. Logo ELC trông thế nào trong hệ mới (đã bỏ màu logo cũ).
3. Nội dung thật: số báo giá, ảnh công trình, bản vẽ mẫu thật (đang là ô giả).
4. Thử trên một điện thoại yếu thật: GPU của máy yếu không đo được từ máy phát triển.
5. Số liệu "dự án" trên DB (72) lệch "hàng trăm công trình" ở trang giới thiệu (ghi chú cũ).

**Việc kỹ thuật còn lại:** trạng thái loading/rỗng/lỗi; z-index; bóng; mobile nav; bấm "trang sau" 354ms ở CPU 6x (cân nhắc `useTransition`/ảo hóa); chuyển bộ kiểm thành job CI thật trong repo; bộ icon đã chọn nhưng chưa gỡ ba bộ cũ (làm ở lúc đổi app); ADR đầu tiên và issue mẹ chưa tạo.
