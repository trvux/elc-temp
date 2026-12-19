# Redesign frontend ELC: thiết kế (bản nháp, chờ duyệt)

Ngày 2026-12-07. Sau khi duyệt, file này vào elc-temp qua PR đầu tiên (`docs/redesign/`), kèm ADR-R001.

## 1. Vì sao

UI hiện tại làm theo cảm tính, không có hệ thống: khách thấy khó dùng, admin làm việc khổ, code UI rối không sửa nổi. Lần chuẩn hoá trước (`docs/rfc-ui-ux-standardization.md`) đi kiểu "đụng đâu sửa đó" trên nền cũ và không đem lại sự nhất quán. Lần này bỏ hết, dựng lại có hệ thống: định nghĩa ngôn ngữ thiết kế trước, rồi tới trang.


## 1b. Khách hàng và vai trò (chủ dự án chốt 2026-12-07)
- Hai nhóm khách bổ trợ nhau (hybrid):
  - **Chủ đầu tư, kiến trúc sư: VRV/VRF, khí tươi ERV/HRV.** High-ticket, dòng tiền trung và dài hạn. **NHÓM ƯU TIÊN: cảm giác đầu tiên của site nhắm vào nhóm này.**
  - **Hộ gia đình mua máy lạnh split/multi.** Dòng tiền nhỏ nhưng đều, ngắn hạn. Vẫn phải có đường đi nhanh tới sản phẩm và Zalo.
- **Nguồn khách (đang triển khai marketing): social media, Google, AI chat... Khách high-ticket là người LẠ tìm thấy ELC, không phải người được giới thiệu.** Ghi chép cũ "khách đến từ giới thiệu" đã SAI, bỏ. Site phải thuyết phục người chưa biết ELC.
- Vai trò ELC: nhà thầu EPC MV&AC, làm in-house từ tư vấn tới bàn giao. Không phải siêu thị điện máy.
- Tiêu chí thiết kế: "từng mảnh là nghệ thuật" (lời Evil Rabbit nói về Rex/Superlogical).
- **Bỏ mọi định hướng UI cũ**: "sạch, tối giản kiểu Linear/Apple/etcd", minh hoạ nét vẽ tay kiểu Anthropic, form nền xanh, hệ `type-*`. Redesign định nghĩa lại từ IA.

## 2. Mục tiêu, không làm, phản mục tiêu

**Mục tiêu**
- App Next mới tinh, tạo bằng `bunx shadcn create` (Base UI, bun). Mọi UI đi ra từ component shadcn, cài bằng CLI hoặc shadcn MCP.
- Theme chỉ dùng token (CSS variable), có sáng và tối.
- Mỗi trang đi đủ 6 tầng: IA, nội dung, wireframe (Figma + kit shadcn), lấy dữ liệu, biến đổi dữ liệu, ViewModel/UI state.
- Mỗi việc có issue với AC, làm theo TDD, quyết định lớn có ADR, có CI chặn.
- Có bảng User Story Map để nhìn lát dọc và lát ngang.

**Không làm**
- Không đổi backend (elc-go) hay hành vi định tuyến. Bước 1.5 và 1.6 của routing vẫn đi riêng.
- Không đổi nội dung trên DB trong luồng này. Tầng "nội dung" chỉ định nghĩa cấu trúc và phân cấp. Viết lại chữ là việc khác.

**Phản mục tiêu** (gặp là coi như hỏng, dù chạy được)
- Hex hay màu cứng, giá trị arbitrary (`p-[11px]`), class `type-*` tự chế: lọt vào app mới.
- Component tự viết thay cho thứ shadcn đã có, hoặc sửa thẳng file gốc trong `components/ui`.
- Hai nguồn theo dõi tiến độ (bảng riêng tách khỏi GitHub).
- Site production sập hay mất URL khi đổi app.

## 3. Ràng buộc
- `main` luôn chạy được. App cũ vẫn phục vụ production tới lúc đổi.
- Luật routing (`ELC/CLAUDE.md`): bảng `urls` là nguồn duy nhất. App mới bê nguyên `proxy.ts` và `shared/lib/routing`, không sửa logic. Không đụng `app/` của app cũ trong khi 1.5/1.6 đang chạy.
- Quy trình: issue, branch ngắn, PR nhỏ, agent review đạt mới merge, squash, chủ dự án bảo mới merge. Việc phát sinh là sub-issue của task chính.
- Dùng bun. VPS nhỏ (đã gỡ Prometheus vì nặng).

## 4. Các cách đã cân nhắc
- **A. Dựng hệ mới trong app cũ, chuyển từng trang.** Loại: `globals.css` áp toàn app nên token cũ và mới đè nhau, chỉ có một `components.json`, đồ cũ lọt sang hệ mới.
- **B. App Next mới bằng `shadcn create`, chuyển từng trang sang, chạy thử ở subdomain, đủ thì đổi một lần.** ĐÃ CHỌN (chủ dự án duyệt 2026-12-07).
- **C. Hai app chạy song song, chia route ở nginx.** Loại: chia route ngoài bảng `urls`, phạm luật routing.

## 5. Thiết kế

### 5.1 Chỗ đặt app mới
- *(Claude chọn)* Thư mục `v2/` trong repo elc-temp, có `package.json` và `components.json` riêng. Lý do: chung issue, Project, CI, CONTRIBUTING, khỏi phải tạo repo mới. Lúc đổi app: `v2/` thay chỗ gốc trong một PR, đồ cũ bị xoá.
- *(Claude chọn)* Bản thử chạy ở `v2.dienmayelc.com.vn`, có noindex, `X-Robots-Tag` và basic auth. Deploy từ `main` qua workflow riêng.

### 5.2 Khởi tạo (lát ngang H0)
1. `bunx shadcn create`: chọn Next, Base UI, bun. **Style (vega, nova, maia, lyra, mira...), base color, icon library, font, radius, menu: tới đây hỏi chủ dự án từng mục.** Lúc đó tra danh sách style mới nhất bằng shadcn MCP hoặc Context7.
2. Cài shadcn MCP cho project (`.mcp.json` trong `v2/`).
3. CI cho `v2/`: typecheck, lint, vitest, build, thêm **luật chặn**:
   - ESLint/stylelint cấm hex, rgb, oklch viết thẳng ngoài file token; cấm giá trị arbitrary của Tailwind.
   - Cấm import UI ngoài `@/components/ui` và các thư viện cho phép (danh sách nằm trong ADR).
   - Cấm sửa file trong `components/ui/` nếu PR thiếu nhãn `ui-override` kèm ADR.
   - Một bài test chạy được cả theme sáng và tối (snapshot token, tương phản tối thiểu WCAG AA cho cặp foreground/background).

### 5.3 Ngôn ngữ thiết kế (lát ngang H1): duyệt từng mục với chủ dự án
Mỗi mục một issue con, chốt xong thì thành token hoặc ADR:
1. Style shadcn (vega, nova, maia, lyra, mira...)
2. Màu: màu thương hiệu, base color (neutral, stone, zinc...), token ngữ nghĩa (primary, secondary, muted, accent, destructive, success, warning, info), màu biểu đồ
3. Sáng và tối: cách ánh xạ, mặc định theo hệ thống hay chọn tay
4. Font chữ: họ chữ (phải đủ dấu tiếng Việt), chữ đơn cách cho số liệu và mã model
5. Typography: thang cỡ, độ đậm, line-height, letter-spacing, cách thay `type-*` bằng token
6. Khoảng cách: thang 4pt, mật độ (gọn hay thoáng), chiều rộng tối đa của nội dung
7. Bo góc (radius)
8. Viền: độ dày, màu, kiểu
9. Bóng và độ nổi (shadow/elevation)
10. Icon: chọn MỘT bộ (hiện có 4 bộ: FontAwesome, Phosphor, Tabler, Lucide)
11. Chuyển động: thời lượng, easing, giảm chuyển động khi người dùng bật reduced motion
12. Breakpoint, lưới, layout
13. Focus ring và trợ năng (tương phản, kích thước vùng bấm)
14. Trạng thái: hover, active, disabled, loading, rỗng, lỗi
15. Ảnh và minh hoạ: tỉ lệ, bo, placeholder
16. Lớp chồng (z-index): header, dialog, toast
17. Giọng văn của UI: nút, thông báo lỗi, trạng thái rỗng

### 5.4 Sáu tầng cho mỗi trang (lát dọc)
| Tầng | Đầu ra | Cách kiểm |
|---|---|---|
| 1 IA | Sơ đồ trang, điều hướng, nhãn (FigJam) | Chủ dự án duyệt |
| 2 Nội dung | Thứ tự ưu tiên từng khối, trường dữ liệu cần có | Chủ dự án duyệt |
| 3 Wireframe | Frame Figma dùng kit shadcn, low-fi, có flow | Chủ dự án duyệt trên Figma |
| 4 Lấy dữ liệu | Hàm gọi API Go (server component), kiểu dữ liệu | Test với fixture |
| 5 Biến đổi | Hàm thuần: map, lọc, sắp | Test đơn vị (TDD) |
| 6 ViewModel/UI state | Hook hoặc hàm dựng props cho component, trạng thái loading/rỗng/lỗi | Test đơn vị + test component |

Tầng 1–3 cần mắt chủ dự án. Tầng 4–6 làm theo TDD, CI chặn.

### 5.5 Bảng User Story Map
- GitHub Project "ELC redesign" (owner u-huey). Cần `gh auth refresh -s project`.
- Hàng ngang trên cùng (backbone) là hoạt động của người dùng:
  - Khách: vào trang chủ, xem sản phẩm (`/san-pham`), xem dịch vụ (`/dich-vu`), xem dự án (`/du-an`), đọc tin (`/tin-tuc`, `/thong-tin`), trang lẻ (`/[slug]`), gửi yêu cầu/liên hệ, đăng nhập magic link.
  - Admin: dashboard, sản phẩm/danh mục/thương hiệu/thuộc tính, dự án, dịch vụ, tin tức, trang, FAQ, đánh giá, yêu cầu khách, redirect, người dùng, cài đặt.
- Hàng dọc là các lát (release): H0 nền, H1 ngôn ngữ thiết kế, rồi R1, R2... mỗi lát gồm một nhóm trang đi đủ 6 tầng.
- Field trong Project: `Hoạt động`, `Lát`, `Tầng` (IA … ViewModel), `Loại` (dọc/ngang).
- Một issue mẹ (epic) "Redesign FE". Mọi task là sub-issue. Việc phát sinh là sub-issue của task đang làm.
- *(Claude chọn)* Thứ tự lát dọc: R1 chuỗi bán hàng của khách (trang chủ, sản phẩm, chi tiết sản phẩm, gửi yêu cầu), R2 dịch vụ và dự án, R3 tin tức và trang lẻ, R4 admin. Đổi cả app (public + admin) một lần khi xong R4.

### 5.6 Quy trình mỗi việc
- Issue: hai dòng (chuyện gì, xong khi nào), AC dạng Given/When/Then, link issue mẹ.
- Branch `feat/N-ten-ngan`. Test viết trước (TDD).
- PR: `Closes #N`, `Part of #<epic>`, theo template sẵn có. CI xanh.
- Review: một agent review (chọn model/effort theo bảng chấm điểm trong CLAUDE.md global). Đạt mới báo chủ dự án. Chủ dự án bảo mới squash merge.
- ADR: `v2/docs/adr/R0NN-*.md` cho mỗi quyết định khó đảo ngược (chọn style, bộ icon, cách đổi app, luật CI).

### 5.7 Điều phối bằng Rex
- Session `elc-fe-redesign` (đã đổi tên). Claude ở pane chính là người điều phối: giữ Project, tạo issue, giao việc.
- Mỗi luồng đang chạy là một pane mới, chạy `claude`, đặt tên theo issue (`r-12-tokens-mau`...). Tối đa 2–3 luồng cùng lúc để chủ dự án còn duyệt kịp.
- Việc cần chủ dự án duyệt (H1, tầng 1–3) thì không chạy song song: duyệt từng mục.

### 5.8 Đổi app
- Điều kiện: mọi trang public trong bảng `urls` đã có trên v2, ma trận URL (`scripts/routing-compare/matrix.py`) chạy trên v2 không lệch, Lighthouse không kém bản cũ.
- Một PR: `v2/` thay chỗ gốc, xoá UI cũ, cập nhật deploy. Có lệnh quay lại.

## 6. Để lại cho người làm
- Tên chính xác của các luật lint, cấu trúc thư mục bên trong `v2/` (theo mặc định của `shadcn create`).
- Cách cấu hình basic auth cho subdomain thử.

## 7. Đã chốt (chủ dự án, 2026-12-07)
- Admin và public đổi CÙNG LÚC, sau khi xong R4. Không chạy hai app song song, không cần ADR routing.
- Figma: file `ELC` (key `rj4Vxg4CjLSgimwZIQkMCP`, https://www.figma.com/design/rj4Vxg4CjLSgimwZIQkMCP/ELC), nằm trong Drafts, gói Free. Kit: shadcn Figma (https://ui.shadcn.com/docs/figma). Cần kiểm giới hạn số lần gọi MCP của gói Free trước khi dựng wireframe hàng loạt.

## 8. Nhật ký chốt ngôn ngữ thiết kế (H1)
| # | Mục | Chốt | Ngày |
|---|---|---|---|
| 0 | Hướng UI | đang chọn (preview `previews/0-huong-ui.html`). Tiêu chí: "từng mảnh là một tác phẩm", độ chăm chút như Rex (Superlogical) / Vercel | |
| 2a | Màu thương hiệu | **Bỏ xanh #243F95 / vàng #F5B419 của logo khỏi hệ màu**: nhìn giá rẻ, không đúng tiêu chí | 2026-12-07 |
| 1 | Style shadcn | **vega**: trung tính, quen mắt, dùng chung public + admin; cá tính đến từ màu/font/ảnh | 2026-12-07 |

## 9. Bằng chứng về khách (2026-12-07)
Nguồn: 22 ảnh chụp chat Zalo/Messenger do chủ dự án gửi + đọc `inquiries` prod (chỉ đếm, không đọc thông tin cá nhân). Giới hạn: chỉ thấy người ĐÃ liên hệ, không thấy người vào site rồi bỏ đi; GA4/GSC chưa đọc.
- `inquiries`: 72 lead từ 2026-07-06 tới 2026-12-06 (tháng 9: 26, 10: 19, 11: 17). Kênh: Zalo 51 (71%), form 15, Messenger 4, hotline 2. Chỉ 3 lead có file đính kèm trên site. Nguồn: không rõ 56, google organic 7, **chatgpt.com 7**, còn lại 2. Dịch vụ được chọn nhiều nhất: cấp gió tươi (4), VRV nhà ở (3), lắp đặt, sửa, thuê, thu cũ (3 mỗi loại).
- Khách mở đầu bằng một câu nhu cầu ngắn (đôi khi kèm file bản vẽ PDF, danh sách thiết bị xlsx, ảnh) và đòi **báo giá, nhanh** ("đang cần gấp", "báo giá sơ bộ").
- Nhân viên luôn hỏi lại cùng một bộ câu: bản vẽ mặt bằng, địa chỉ/tên dự án, đang xây hay đang dùng, bên chủ đầu tư hay tổng thầu hay tư vấn thiết kế, chỉ cung cấp thiết bị hay có lắp đặt, diện tích/số tầng.
- Nhiều loại người, không chỉ hai nhóm: chủ đầu tư (xin giá tách máy / công lắp), đơn vị tư vấn thiết kế (lập dự toán, cần báo giá để trình duyệt), khách công trình lớn viết sẵn brief dài, nhà phố/căn hộ hỏi khí tươi theo MÃ MODEL (P5-CLS 4.0E, Q6), bên mua thiết bị cần cung cấp thôi (gửi bảng mã FCFC/RZFC...), thuê máy sự kiện, thanh lý máy cũ (gửi ảnh).
- Chưa thấy người hỏi "công ty có uy tín không". Điều họ làm là đưa tài liệu và đòi giá.

### 9b. GA4 (đọc 2026-12-07, 28 ngày 9/11–6/12, property 542137830)
- Quy mô nhỏ: 331 người dùng, 359 phiên, 521 lượt xem, 1,57 lượt xem/người.
- Kênh: Direct 54,6% (tỉ lệ tương tác 36%), Organic Search 28% (59%), Organic Social 7% (36%), **AI Assistant 5% (83% tương tác, 6,4 sự kiện/phiên, tốt nhất)**, Shopping 2,5%, Referral 1%.
- Trang xem nhiều nhất: `/` (27%), rồi trang dịch vụ khí tươi, `/tin-tuc`, `/form` (người vào form ở lại 1 phút 46 giây, lâu nhất), `/san-pham`, các trang sản phẩm Daikin lẻ.
- Chưa đọc GSC (truy vấn tìm kiếm); chưa lọc theo loại khách.
- Chủ dự án chốt: khách không mua lẻ (kiểu 1 máy 1HP) mới đáng kể; **dự án là nguồn doanh thu lớn nhất**.

### 9c. GA4 + GSC qua API (service account `dien-may-elc`, đọc 2026-12-07; script ở scratchpad, chỉ đọc)
- GA4 90 ngày: Paid Search 1.836 phiên (Ads, tạm dừng từ ~10/10) áp đảo; landing page nhiều nhất toàn trang máy lạnh/dịch vụ dân dụng, nên bức tranh 90 ngày thiên về khách lẻ vì quảng cáo, khác với 28 ngày gần đây. Sự kiện: `qualify_lead` 35, `click_zalo` 25, `generate_lead` 4 (form), `lead_form_step` 14.
- GSC 90 ngày (7/9–5/12): 864 truy vấn, 4.247 hiển thị, **14 click**. Nhóm công trình (điều hòa trung tâm, VRV, thi công, biệt thự, văn phòng): 677 hiển thị, 0 click, hạng trung bình 40–80. Nhóm khí tươi: 155 hiển thị, 0 click. Có cầu tìm kiếm cho dự án nhưng ELC chưa lên top (điều hòa trung tâm: hạng 62).
- Kết luận tạm: kênh tìm kiếm tự nhiên đang gần như không đem khách; khách dự án thực tế đến qua Zalo/Messenger/AI chat/Ads. Đây là lý do trang đích phải tự đứng được và giữ nội dung có cấu trúc cho AI trích dẫn.

### 9d. Sở thích UI đã nêu (2026-12-07)
- Thích: style 6 (glass "như nước") và 12 (editorial dễ nhìn, nhưng sợ nhiều chữ làm khách bỏ).
- Từ Rex (superlogical.com/rex): sản phẩm thật làm nhân vật chính, rất kiềm chế, panel phẳng bo lớn xếp chồng, một nút đặc + một nút xám chìm.
- **Thích rõ: chữ HAI TÔNG** (đoạn văn: câu đầu đậm/trắng, phần sau xám; tiêu đề: "Gửi bản vẽ." trắng, phần sau xám), sans chặt kiểu Geist. Giữ làm công cụ phân cấp chính.
- Chê v1–v3: "toy", không nhất quán (13 cỡ chữ, 10 kiểu padding, 4 kiểu bo góc trong một màn). Quyết: chốt luật (thang chữ, lưới 4pt, 3 bậc bo góc, 2 lớp chất liệu, luật serif/mono) TRƯỚC khi dựng màn.

### 9e. Số đo thật từ superlogical.com/rex (2026-12-07, đo bằng computed style)
- Chữ: Suisse Intl (thương mại) cho giao diện, JetBrains Mono cho dữ liệu/code. **Mọi chữ độ đậm 400, kể cả h1.** Hero 53px/56px, letter-spacing -3.5%; h2 19px (-1%), 25px (-2%); chữ nhỏ 14px (-0.5%). Phân cấp = cỡ + hai tông + letter-spacing âm, không dùng chữ đậm.
- Màu: chữ #ecece9 ấm, nền panel ~#191b18 và #222220, xám phụ ~#737b6f / #82878c; màu nhấn duy nhất hay gặp: periwinkle rgb(143,159,255); cam rgb(255,139,93) chỉ cho code.
- Bo góc: 999 (nút), 11, 14, 50% (chấm). Panel phẳng bo lớn xếp chồng, hero là ảnh sản phẩm thật.
- Docs: cột điều hướng trái, thân bài hẹp, đoạn văn hai tông (câu đầu sáng, phần sau xám), link gạch chân, code inline có nền.

### 9f. Ngôn ngữ v0 (preview `previews/1-ngon-ngu-v0.html`, chờ duyệt)
Chữ 6 bậc 12/14/16/24/40/56, letter-spacing theo bậc, Geist 400/500 + Geist Mono cho dữ liệu; khoảng cách 4/8/16/24/32/48/64; bo góc 8/16/999; 2 lớp chất liệu (đặc, kính chỉ cho lớp nổi); trung tính ấm + 1 màu nhấn. Bộ kiểm tự động trong trang: màn trang vào dùng 5 cỡ chữ, 5 padding, 3 gap, 3 bo góc, tất cả nằm trong token.

### 9g. Layout và responsive của Rex (đo 2026-12-07) và trang vào v1
- Layout Rex: lề ngoài 6px, khoảng cách khối 6px, MỌI khối bo 14px, mỗi khối cao bằng một màn hình, chỉ 3 loại chiều rộng (full, nửa, một phần ba), padding 64–72px. Nền trang trắng; khối xen kẽ xám ấm nhạt (#f1f1f0), tối (#191b18) và đen (#070708). Tương phản đến từ khối, không từ hiệu ứng. Kính chỉ ở thanh điều hướng nổi (76% paper, blur 10px, saturate 1.4).
- Màu Rex: 4 biến gốc (ink #ececea, paper #10120f, muted #737b6f, rule = ink 14%), mọi màu khác pha bằng color-mix. Theo prefers-color-scheme, không có nút chuyển.
- Breakpoint Rex: mốc chính 56rem (896px); thêm 30, 40, 48, 64, 80rem; có cả điều kiện theo chiều cao (>=1006px). Tiêu đề dùng clamp(2.75rem, 1rem + 6.4vw, 6.5rem).
- v1 (previews/2-trang-vao-v1.html): bản đầu hỏng hoàn toàn trên 820px và 390px (cột bị bóp, chữ 56px bẻ từng chữ, nav tràn). Đã sửa theo mốc 56rem/30rem, chỉ đổi token. Kiểm tự động: 6 cỡ chữ, 5 padding, 3 gap, 4 bo góc, đều trong token. Còn lỗi nhỏ: tiêu đề 56px ở cột hẹp bẻ "phương / án".
- Cách kiểm responsive: resize_window không đổi được innerWidth; dùng iframe đúng cỡ (previews/rwd.html?u=...&t=light).

### 9h. Cơ chế lõi của Rex (đào 2026-12-07) và cách áp dụng cho ELC
1. Một công thức xuất hiện cho mọi thứ: trồi 12px + mờ 3px nét dần + so le 40ms + 0,6s + ease(.22,1,.36,1) (biến gốc --stagger-*). ELC: token --rise/--blur/--stagger/--d3, gắn data-rise tự động theo thứ tự phần tử.
2. Bộ easing rất ít (~4), thời lượng 0,15–0,6s. ELC: --ease-out, --ease-sheet, --d1/--d2/--d3.
3. Hình học một biến (--pane-radius 14px). ELC: bo góc 8/16/999 (chưa gộp một biến).
4. Sản phẩm thật làm nhân vật VÀ chuyển động (23 canvas, 2 video, keyframes tab-insert/arrive/depart, chain-flow, pulse). ELC: bản vẽ + đường ống tự vẽ ra (stroke-dashoffset), phòng sáng lên khi rê chuột.
5. Texture: keyframes grain/band (hạt phim). ELC: lớp noise SVG overlay trên gradient, animation steps().
6. Mỗi khối một thông điệp; chữ 400 hai tông; màu từ 4 biến gốc.
Hạn chế khi đào: một số lệnh đọc bị chặn (dữ liệu có query string/cookie nên không xem được URL media, script); không xác định được thư viện JS cụ thể. Trang Rex là SvelteKit + Tailwind.
Preview: previews/3-trang-vao-v2.html (kiểm tự động vẫn đạt: 6 cỡ chữ, 5 padding, 3 gap, 4 bo góc).

## 10. Quyết định đợt 2026-12-07 (chiều)
| Mục | Quyết định | Nguồn |
|---|---|---|
| shadcn | Code tải về là nền xuất phát, **được sửa thẳng file component** để đúc ra ngôn ngữ riêng. Thay thế điều "không sửa file gốc" ở mục 2. Cần ADR: ghi rõ file nào đã chỉnh, vì sao, để `shadcn add`/cập nhật sau không ghi đè mất | mày |
| Icon | **Lucide** (một bộ duy nhất; gỡ FontAwesome, Phosphor, Tabler) | mày |
| Font | **Geist + Geist Mono**. Đã kiểm: Google Fonts có subset `vietnamese` cho cả hai. Loại: Instrument Sans, Figtree, Funnel Sans (không có subset tiếng Việt). Rex dùng Suisse Intl (có phí), ta chỉ lấy cảm hứng | đo 2026-12-07 |
| Hai tông | Mày chỉ "lấy cảm hứng từ Rex", không bắt buộc bám sát | mày |
| Bo góc | Đo trên Rex: 14px khối lớn, 11px nút điều khiển bên trong, 999px nút/chip, 50% chấm, 24–25px khung minh họa lớn. **Quy luật: đồng tâm, bo trong = bo ngoài − khoảng đệm (14 − 3 = 11).** Token ELC: 14 / 11 / 999 | đo |

### Giọng văn UI (tao chọn theo ủy quyền; mày DUYỆT 2026-12-07)
1. Người dùng là "bạn". ELC xưng "ELC", không "quý khách", không "chúng tôi" lặp lại.
2. Hai tông: câu chính một ý (khoảng 8 từ trở xuống), câu sau là điều kiện hoặc chi tiết.
3. Nút = động từ + đối tượng: "Gửi bản vẽ", "Xem công trình", "Nhắn Zalo". Không "Click", "Submit".
4. Không dấu chấm than, không emoji, không "tuyệt vời". Không hứa thời hạn hay số liệu ELC chưa xác nhận (luật bất biến): dùng "sau khi kỹ sư xem bản vẽ", "theo hợp đồng".
5. Số liệu có đơn vị đầy đủ và viết bằng mono: "12.000 BTU", "350 m³/h".
6. Lỗi: nói chuyện gì xảy ra + việc làm tiếp, không đổ lỗi, không "Oops". Ví dụ: "Chưa gửi được bản vẽ. Tệp lớn hơn 17 MB, hãy nén lại hoặc gửi qua Zalo."
7. Trạng thái rỗng: nói đang trống + bước tiếp. Ví dụ: "Chưa có yêu cầu nào. Yêu cầu mới sẽ hiện ở đây."
8. Đang tải: danh từ đang làm, tối đa 4 từ: "Đang gửi bản vẽ".
9. Dùng từ khách gõ ("máy lạnh", "máy cấp khí tươi"), tránh "EPC", "MV&AC" trong giao diện.
10. Tiêu đề giao diện viết hoa chữ đầu câu (sentence case). Bài nội dung trong DB giữ quy ước riêng.

## 11. Kiểm chứng: đúc ngôn ngữ ELC từ shadcn thật (spike 2026-12-07, ngoài repo, scratchpad)
Dựng: `bunx shadcn@latest init -t next -b base -p vega` (Next 16, Base UI, Tailwind 4, Lucide) + add card, input, badge, separator, toggle-group. Sau đó sửa token và file component, dựng lại màn trang vào, kiểm bằng trình duyệt thật.
- **Kết quả: đúc được.** Đo trên trang chạy thật: Geist (có tiếng Việt), h1 56px/-3,5%, nút 48px dạng viên thuốc, thẻ bo 14px không bóng, `--radius-md` = 11,2px (khớp 11px của Rex nhờ hệ số 0,8 sẵn có), chế độ sáng và tối chạy, responsive đúng ở 1440/820/390.
- **Độ lệch khỏi file gốc shadcn:** button.tsx 10 dòng đổi/57, card.tsx 2/102, input.tsx 2/19, badge/separator/toggle/toggle-group nguyên bản; globals.css viết lại gần hết (133 dòng đổi/128). Nghĩa là: ngôn ngữ nằm ở TOKEN, không ở file component.
- Cơ chế chính: 4 biến gốc (paper, ink, muted-ink, brand) → mọi token shadcn là color-mix; một biến `--radius`; thang chữ khai báo trong `@theme` (text-d/h/l); breakpoint `md` đặt lại 56rem; chuyển động bằng class `.rise/.duct/.node` + token easing.
- Sửa file gốc shadcn: button (rounded-full, h-12, text-base, bỏ hover-mờ), card (bỏ shadow và ring, rounded-lg), input (h-12, bỏ shadow). Gợi ý ADR: giữ danh sách này, mỗi lần `shadcn add` thì diff lại.
- Lỗi còn lại: tiêu đề 56px ở cột trái 1/3 trên màn 1440 bị bẻ "Gửi bản / vẽ." (cột quá hẹp cho cỡ chữ này). Bản gốc Next còn `lang="en"` và Inter, đã đổi sang vi và Geist.
- Chưa kiểm: arbitrary value ban trong CI (page.tsx đã tránh, chưa có lint), tương phản chữ phụ trên khối, hiệu năng kính + hạt phim trên máy yếu, các component phức tạp (Dialog, Select, Table) cho admin.

## 12. Luật bắt buộc bổ sung (mày yêu cầu 2026-12-07) và kết quả kiểm
### Luật bắt buộc
1. **HTML ngữ nghĩa đúng chuẩn (SEO và GEO), bắt buộc, CI chặn:** một `<h1>`, tiêu đề không nhảy cấp; `<header>`, `<nav aria-label>`, một `<main>`, `<footer>`; mỗi `<section>` có tên (aria-labelledby); danh sách dùng `<ul>/<ol>/<li>`; dữ liệu dạng bảng dùng `<table>` có `<caption>` và `<th scope>`; hình dùng `<figure>/<figcaption>`, `<img>` có alt + width + height; nút bấm là `<button>`, chuyển trang là `<a href>`; form có `<label>`; skip link; `lang="vi"`. Không dùng `<div>` thay cho các thẻ trên.
2. **Chiều rộng, chiều cao, overflow, bắt buộc:** không cuộn ngang ở 320/390/820/1440; không phần tử nào tràn khung; dùng `min-w-0` cho phần tử con của grid/flex; `min-h-` thay vì `h-` cố định cho khối có chữ; bảng bọc `overflow-x-auto`; menu và popup có `min-w` đủ cho chữ dài tiếng Việt; chữ cắt có chủ đích phải kèm `title`; ảnh có `aspect-ratio` hoặc width/height để không nhảy bố cục; từ dài dùng `break-words`; vùng bấm tối thiểu 24px (WCAG 2.5.8), khuyến nghị 44px trên cảm ứng.
3. **Quy trình `shadcn add`:** không bao giờ dùng `--overwrite`; chạy `--dry-run` trước; khi CLI hỏi ghi đè file đã chỉnh thì trả lời "n". (Đã gặp thật: `add dialog` đòi ghi đè `button.tsx`; mặc định không ghi đè.)

### Kết quả kiểm (spike, 2026-12-07; pass tại localhost, trang đã hydrate)
- **Lint thiết kế** (`scripts/check-design.mjs`): cấm giá trị Tailwind tùy ý, màu viết thẳng, bộ icon ngoài Lucide, style cứng bằng px. Kiểm hai chiều: sạch trên code thật, bắt đủ 3 loại lỗi trên code cố ý sai. Sửa một lần: luật hex báo nhầm mã yêu cầu `#1042` nên đã siết.
- **Kiểm ngữ nghĩa + kích thước trong trình duyệt** (`public/audit.html`, 4 độ rộng): kiểm hai chiều (trang cố ý hỏng bị bắt 15 lỗi ngữ nghĩa + 3 lỗi kích thước). Trang vào và trang admin: 0 lỗi ở cả bốn độ rộng. Lỗi thật đã bắt và sửa: liên kết điều hướng cao dưới 24px; admin thiếu skip link và `<nav>`.
- **Tương phản (WCAG AA):** bản đầu có 4 chỗ không đạt (3,09 đến 4,39). Đã chỉnh chữ phụ (sáng #62645e, tối #8c9188) và sửa `.inverse` (bị Tailwind đè, khối đảo màu thật ra không đảo). Sau sửa: 0 lỗi ở sáng và tối. Chưa đo bằng công cụ: chữ nằm trên gradient + kính (bỏ qua 19 phần tử, tính tay đạt khoảng 4,7 đến 5,1).
- **Hiệu năng kính + hạt phim:** máy mạnh màn 120Hz, 8,3ms/khung, 0 khung rớt, bốn điều kiện bằng nhau. KHÔNG chứng minh gì cho điện thoại cũ (không giả lập được CPU yếu). Đã thêm lối thoát CSS (`prefers-reduced-transparency`, class `.lite`). Việc còn lại: thử trên máy yếu thật hoặc DevTools CPU throttle 6x.
- **Component admin** (Table, Select, Checkbox, Dropdown, Dialog, Input): chạy đúng theo token, bấm thật được. Lỗi bắt khi bấm thật: menu thao tác quá hẹp làm chữ bẻ dòng (sửa `min-w-56`); lớp phủ Dialog dùng `bg-black/10` cứng (đổi `bg-foreground/10`). Cần chế độ mật độ cao: dùng `size="sm"` và `h-8` ở nơi dùng.
- **Cạm bẫy môi trường:** Next 16 dev chặn tài nguyên client khi vào bằng `127.0.0.1` (server ở `localhost`), trang không hydrate và mọi thứ tương tác "chết". Dùng `localhost` hoặc đặt `allowedDevOrigins`. Lần kiểm đầu trên 127.0.0.1 chạy trên bản chưa hydrate nên đã làm lại.
### File shadcn đã sửa (cho ADR), tổng độ lệch
button.tsx (~10 dòng), card.tsx (~4 dòng: bỏ shadow/ring, thêm prop `as`), input.tsx (2), dialog.tsx (1: màu lớp phủ). Nguyên bản: badge, separator, toggle, toggle-group, table, select, checkbox, dropdown-menu, tabs.


### ĐÍNH CHÍNH (2026-12-07, sau mục 9e)
Ghi chú ở 9e cho rằng periwinkle là màu nhấn của Rex là SAI (đó là màu chữ trong ảnh terminal mô phỏng). Rex dùng token focus tím #873ac2 / #c989fe, accent cam #ff8b5d chỉ cho mã nội tuyến. Xem `research/rex-mechanisms.md`.
