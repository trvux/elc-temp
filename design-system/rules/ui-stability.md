# Luật ổn định UI/UX (bổ sung ngoài kích thước và overflow)
Nhãn: **[CI: tên]** có chốt chặn tự động (đã thử hai chiều: sạch trên code đúng, bắt đúng trên code cố ý sai) · **[tay]** reviewer kiểm tay, có trong checklist PR · **[chưa đo]** biết là rủi ro nhưng chưa có cách đo ở đây.
Chốt chặn nằm ở `v2/scripts/`. `rules/size-overflow.md` và `rules/html-semantic.md` là hai nhóm đã có riêng.

## A. Nhảy bố cục và hình học
- Không nhảy bố cục khi tải: CLS < 0,1. Ảnh có `width`/`height` + khung `aspect-*` (dùng `Media`); khung xương cùng kích thước với nội dung thật; không chèn nội dung phía trên nội dung đã hiện. **[CI: audit-ux.mjs]**
- `scrollbar-gutter: stable` (đã đặt) để trang không giật ngang khi xuất hiện thanh cuộn. **[tay]**
- Chiều cao cả màn hình dùng `min-h-svh`; thanh cố định tính `env(safe-area-inset-*)` và `viewport-fit=cover` (đã khai báo). **[CI: audit-ux.mjs kiểm viewport]**
- Thanh dính: đặt biến `--header-h`; `scroll-padding-top`/`scroll-margin-top` đã gắn sẵn để neo không bị che. **[CI: audit-ux.mjs "neo trang"]**
- Thang z-index duy nhất (ADR-0011): 0 / 10 raised / 20 header / 40 overlay / 50 dialog / 55 popover / 58 tooltip / 60 toast. Cấm `z-9999`; `z-50` chỉ cho dialog/sheet/drawer. **[CI: check-design + audit-ux + audit-dialog]**
- Không lồng vùng cuộn trong vùng cuộn nếu tránh được; sticky chỉ trong vùng cuộn đã khai báo. **[tay]**

## B. Chữ
- **Dòng cách đủ cho dấu chồng tiếng Việt:** cần ≥ 1,235 × cỡ chữ ở bậc lớn (số đo xấu nhất, Linux) (đo bằng ký tự Ậ Ỗ Ể... + đuôi g, y, p). Token hiện hành (ADR-0010): d/h 1,25; l 1,25; nhãn mono hoa 1,5. Dòng cách chặt kiểu Latin (1,06) bị cấm. **[CI: check-diacritics.mjs]**
- Chữ chính ≥ 16px; ô nhập ≥ 16px trên điện thoại (iOS tự zoom nếu nhỏ hơn). **[CI: audit-ux.mjs + check-design (Input text-sm)]**
- Tôn trọng cỡ chữ người dùng: dùng `rem`; phóng chữ 200% không cuộn ngang, không mất nội dung. **[CI: audit-ux.mjs]**
- Chữ dài: `break-words`; đoạn văn ≤ 70 ký tự mỗi dòng (`prose-elc`); tiêu đề `text-balance`. **[tay]**
- Số liệu, giá, thông số dùng mono hoặc `tabular-nums` để cột thẳng hàng. **[tay]**
- Không đưa chữ vào ảnh (SEO, GEO, trợ năng). **[tay]**
- Font: `next/font` tự host + `size-adjust` để đổi font không nhảy; subset có `vietnamese`. **[CI: CLS]**

## C. Tương tác
- Vùng bấm ≥ 24px (WCAG 2.5.8; chặn), khuyến nghị 44px cảm ứng; link nội tuyến trong câu được miễn. **[CI: audit.mjs]**
- Mọi điều khiển có dấu focus nhìn thấy; Tab đi hết trang theo thứ tự hợp lý, không `tabindex > 0`; thao tác được bằng bàn phím. **[CI: audit-ux.mjs "bàn phím"]**
- Hộp thoại: giữ focus bên trong, trả focus khi đóng, Esc đóng (Base UI lo; kiểm khi dùng component mới). **[tay]**
- Thông tin chỉ hiện khi rê chuột là cấm (cảm ứng không rê được); hover chỉ là phần thêm. **[tay]**
- Chống gửi hai lần: nút đang xử lý bị vô hiệu + hiện `Busy`; không dựa vào chữ "Đang..." mà vẫn cho bấm. **[tay]**
- Cuộn khi mở hộp thoại không làm trang giật (nhờ `scrollbar-gutter`). **[tay]**
- Cử chỉ (kéo, vuốt) luôn có cách thay bằng nút. **[tay]**

## D. Trạng thái (dùng `patterns/states.tsx`)
- Mọi khối dữ liệu có **đủ bốn trạng thái:** đang tải (`LoadingBlock`, cùng kích thước nội dung), rỗng (`EmptyState`), lỗi có hành động thử lại (`ErrorState`), có dữ liệu. Thiếu một trạng thái là lỗi thiết kế.
- Form: lỗi nằm dưới ô (`FieldMessage` + `aria-describedby` + `aria-invalid`), giữ nguyên dữ liệu đã nhập khi lỗi, nói rõ cách sửa, kiểm khi rời ô hoặc khi gửi (không kiểm lúc đang gõ). **[tay]**
- Trạng thái = chấm màu + chữ (`StatusDot`); màu không là kênh duy nhất. **[tay]**
- Mất mạng, tải chậm, 404, 500, hết phiên đăng nhập: có màn hình riêng theo giọng văn `rules/voice.md`. **[chưa làm xong, xem GAPS.md]**

## E. Nội dung động (dữ liệu xấu là chuyện thường)
- Thử mọi khối với: tên rất dài, rỗng, `null`, số 0, số rất lớn, ảnh hỏng, bảng 12 cột, đường dẫn dài không ngắt. Trang `/mau` trong v2 là nơi thử. **[CI: audit trên /mau]**
- Rich-text từ DB (`Prose`): bảng cuộn trong khối, ảnh `max-width: 100%`, code cuộn ngang, iframe giữ tỉ lệ. **Biên tập viên phải thêm `<caption>` cho bảng và `th scope`** (bộ lọc nội dung nên tự thêm `scope`; thiếu caption thì chặn lúc lưu). **[CI: audit.mjs kiểm bảng]**
- Định dạng vi-VN: số `11.890.000đ`, ngày `dd/MM/yyyy`, múi giờ `Asia/Ho_Chi_Minh`. Dùng một hàm định dạng chung. **[tay]**
- Ảnh hỏng/chậm có khung nền (`bg-muted`) và `alt` có nghĩa. **[tay]**

## F. Hiển thị và môi trường
- Sáng/tối theo hệ thống, không chớp sai chủ đề khi tải (`next-themes` chèn script trước khi vẽ); `color-scheme` khai báo để ô nhập, thanh cuộn gốc khớp chủ đề; `theme-color` khớp `--paper`. **[CI: check-design kiểm theme-color khớp token]**
- `prefers-reduced-motion` tắt mọi hoạt ảnh (kể cả `animate-spin`, `animate-pulse`); `prefers-reduced-transparency` và `.lite` tắt kính. Đổi màu và vòng focus ngắn không tính là chuyển động. **[CI: audit-ux.mjs "giảm chuyển động"]**
- Chế độ tương phản cao (`forced-colors`): dấu focus không chỉ dựa vào `box-shadow`. **[chưa đo]**
- In ấn: chưa có stylesheet in. **[chưa làm, xem GAPS.md]**
- Phiên bản trình duyệt cũ và **trình duyệt trong Zalo/Messenger** (khách đến từ đây): kính mờ, `color-mix`, `svh`, `:has()` có thể không chạy. Chưa kiểm trên webview thật; cần `@supports` dự phòng và kiểm tay trên điện thoại. **[chưa đo, rủi ro cao với ELC]**

## G. Hiệu năng cảm nhận
- Mục tiêu: CLS < 0,1 (đo), LCP < 2,5s và INP < 200ms (chưa đo trong CI). Hoạt ảnh chỉ trên `transform`/`opacity`. **[CLS: CI; còn lại chưa đo]**
- Danh sách dài: phân trang hoặc ảo hóa; thao tác trên bảng 25 dòng phải phản hồi < 100ms ở máy thường (đo: 46ms; ở CPU chậm 6 lần: 354ms, cần `useTransition`). **[tay]**
- Kính và hạt phim: chi phí luồng chính ≈ 0 (đo ở CPU chậm 6 lần), nhưng GPU máy yếu **chưa đo**. Lối thoát: `.lite`. **[chưa đo]**

## H. Nền tảng
- `meta viewport` có `width=device-width`; cấm `user-scalable=no` / `maximum-scale=1`. **[CI: audit-ux.mjs]**
- Dev: truy cập qua `localhost` hoặc `allowedDevOrigins`, không thì trang không hydrate mà không báo lỗi. **[cấu hình đã đặt]**
- Banner đồng ý cookie và nút nổi (chat) không che CTA chính, không gây nhảy bố cục, dùng `z-toast`. **[chưa làm, xem GAPS.md]**
- Sự kiện GA4 hiện có (`generate_lead`, `qualify_lead`, `click_zalo`, `lead_form_step`...) phải còn nguyên khi làm lại. **[tay, cần test khi làm form]**

## F. Môi trường người dùng (bổ sung 2026-12-07, ADR-0008 mục 6; chốt chặn `v2/scripts/audit-env.mjs`, `v2/scripts/audit-dialog.mjs`)
- **Tương phản cao (forced-colors):** vòng focus phải là `outline` thật (box-shadow bị bỏ). Đã có luật toàn cục `@media (forced-colors: active)`. **[CI: audit-env]**
- **In:** không cuộn ngang, ẩn header/thanh cố định, nền trắng chữ đen, hiện địa chỉ liên kết ngoài. **[CI: audit-env]**
- **Giảm độ trong suốt:** `.glass` thành nền đặc (`prefers-reduced-transparency`). **[tay]** (Chrome chưa giả lập được)
- **Điện thoại nằm ngang (844x390):** không cuộn ngang; thanh cố định/dính ≤ 30% chiều cao. **[CI: audit-env]**
- **Bàn phím ảo:** cửa sổ thấp 320px, ô nhập khi focus phải thấy được và không bị thanh cố định che. **[CI: audit-env]**
- **Khoảng cách chữ WCAG 1.4.12** (dòng 1,5, chữ 0,12em, từ 0,16em, đoạn 2em): không cuộn ngang, không cắt chữ; thay cho "chữ dài thêm 40%". **[CI: audit-env]**
- **Chữ cắt bằng ellipsis** phải có `title`/`aria-label`; **ảnh không tải được** bị bắt; **nút đang xử lý** phải bị vô hiệu. **[CI: audit-env]**
- **INP:** CPU chậm 4 lần, bấm tối đa 6 nút, ≤ 200ms. **[CI: audit-env]**
- **Vùng bấm 44px:** chỉ báo cáo số lượng (thang nút xs 32 / sm 40 là quyết định thiết kế). **[báo cáo]**
- **Hộp thoại:** mở bằng nút, focus vào trong, Tab không thoát, menu mở từ trong nằm trên hộp thoại, Esc đóng từng lớp, trả focus về nút. **[CI: audit-dialog]**
- **Định dạng vi-VN:** số, tiền, ngày, giờ chỉ qua `lib/format.ts` (`formatVnd`, `formatNumber`, `formatDate`, `formatTime`; múi giờ Asia/Ho_Chi_Minh). `Intl.*` và `toLocale*String` bị cấm ở `app/` và `components/`. **[CI: check-design]**
- **Bảng rộng:** bóng mép báo còn nội dung cuộn (CSS, không JS). **[tay]**
- **Tooltip:** chỉ là phần thêm; thông tin quan trọng không chỉ nằm trong tooltip. **[tay]**

## G. Bổ sung 2026-12-07 (lần 2; chốt chặn `audit-env`, `audit-dialog`, `audit-offline`)
- **Tự điền (WCAG 1.3.5):** ô nhập cá nhân (họ tên, điện thoại, email, địa chỉ) phải có `autocomplete`. **[CI: audit-env]**
- **Tiêu đề trang không trùng** và không rỗng (WCAG 2.4.2) trong tập trang kiểm. **[CI: audit-env]**
- **Focus không bị thanh dính che** (WCAG 2.4.11), Tab xuôi và ngược, ở 1280px và 390px. **[CI: audit-env]**
- **Phóng 400% / reflow** (WCAG 1.4.10): cửa sổ 320x256 không cuộn ngang. **[CI: audit-env]**
- **Nút/liên kết chỉ có icon phải có nhãn** (aria-label hoặc chữ ẩn). **[CI: audit-env]**
- **Hộp xác nhận nguy hiểm:** focus đầu tiên rơi vào nút an toàn, không phải nút nguy hiểm. **[CI: audit-dialog]**
- **Toast:** ở tầng `z-toast` (60), không bị lớp khác che. **[CI: audit-dialog]**
- **Tóm tắt lỗi đầu form:** mỗi liên kết trỏ tới ô nhập có thật và focus được. **[CI: audit-env]**
- **Mất mạng:** có thông báo, tự mất khi có mạng lại. **[CI: audit-offline]**
- **Chỉ làm tay (CI không có):** Safari, Firefox, VoiceOver, TalkBack, Android thật, giảm độ trong suốt: xem `rules/manual-testing.md`.
