# IA khung site (shell): bản nháp để chủ dự án sửa
Trạng thái: **nháp, đã có quyết định ở mục 0 (2026-12-08)** · 2026-12-07 · người viết: Claude. Nhãn: **[đo]** số liệu thật (DB, đọc chỉ đọc) · **[app cũ]** lấy từ mã app hiện tại · **[đề xuất]** Claude đặt, chưa duyệt · **[hỏi]** cần chủ dự án quyết.

Khung (shell) là phần bọc quanh `<main>` và có mặt ở mọi trang cùng khung: header, menu, chân trang, thanh hành động toàn site, thông báo chung. Quyết MỘT LẦN ở đây, rồi IA từng trang chỉ lo phần `<main>`. Trong code mỗi khung là một Next `layout`; trang không tự chèn header/footer.

## 0. Đã chốt (2026-12-08, ADR-0012: "làm giống Rex")
Các câu [hỏi] bên dưới đã được chủ dự án trả lời (menu **Gọn**, nút chính trong header **có**, tìm kiếm theo mã model **có**, chân trang hiện **cả 4 chi nhánh**) và bổ sung: **làm giống Rex**. Hệ quả cho khung Public, theo `rules/interaction-motion.md`:
- **Header:** thanh tràn ngang, kính mờ, không bo, cao 56px, đường chân 1px. Trang có hero (trang chủ): ẩn ở màn đầu, trượt xuống khi cuộn qua hero; trang nội dung: luôn hiện. Bản "viên thuốc" bo tròn ở bản xem thử đầu **bị thay** (nó là lựa chọn của Claude, không phải của Rex).
- **Menu lớn chỉ ở Sản phẩm** (đã chốt Gọn); Dịch vụ, Dự án, Tin tức, Giới thiệu là liên kết thẳng.
- **Điện thoại:** menu **toàn màn hình** trượt từ phải (thay sheet bên phải), nút ☰ thành X tại chỗ; ELC bẫy focus và `inert` phần còn lại (khác Rex).
- **Tìm kiếm:** nút bung thành hộp (View Transition); mã model là kiểu tìm chính; bản xem thử chưa nối máy chủ.
- **404/lỗi:** trang riêng, 404 thật, có đường đi tiếp; hình do ELC làm.
- **Khung Toàn màn và Đăng nhập** giữ như bảng dưới; header chỉ logo giữ thanh tràn ngang cùng kiểu.
- **Mặc định theo ADR-0012:** trang chủ ELC ẩn header ở màn đầu (hero tự chứa nút "Gửi bản vẽ"); chủ dự án có thể xác nhận hoặc đổi ở `pending/DECISIONS.md` mục 14. Chưa chốt: hình 404 của ELC (mục 13).

## 1. Bốn khung
App cũ đã chia sẵn bốn route group **[app cũ]**. Giữ nguyên bốn khung này.

| Khung | Route group | Dùng cho | Header | Chân trang | Ghi chú |
|---|---|---|---|---|---|
| Public | `(public)` | trang chủ, sản phẩm, dịch vụ, dự án, tin tức, thông tin, trang tĩnh | đầy đủ | đầy đủ | khung chính |
| Đăng nhập | `(auth)` | `/login`, magic link | chỉ logo | rút gọn | không có menu, tránh khách đi lạc |
| Toàn màn | `(fullscreen)` | `/form` nhận hồ sơ | chỉ logo + "Thoát" | không | khách tập trung điền, ít điểm thoát; có GA4 events riêng |
| Admin | `(admin)` | quản trị ~22 mục | thanh trên | không | sidebar + bảng: làm sau khi xong public |

## 2. Header (khung Public)
**Nội dung [app cũ, đề xuất giữ]:** logo · menu chính 5 mục: **Sản phẩm · Dịch vụ · Dự án · Tin tức · Giới thiệu**.
- **Sản phẩm** mở menu lớn: cột "Khám phá" (Tất cả sản phẩm + 4 nhóm), cột danh mục của nhóm chính (Máy lạnh), cột Thương hiệu nổi bật.
- **Dịch vụ** mở menu lớn: mỗi "mảng" một cột (Thi công hệ thống, Dịch vụ máy lạnh, ...) liệt kê dịch vụ, kèm "Tất cả dịch vụ".
- **Dự án** mở menu lớn: cột theo loại công trình (Nhà ở, Thương mại, Công cộng, Công nghiệp) kèm "Tất cả dự án".
- **Tin tức** và **Giới thiệu**: liên kết thẳng.
- Dữ liệu menu lấy từ DB (nhóm, danh mục, thương hiệu, dịch vụ, loại công trình), thứ tự nhóm do mã quyết (`buildNavGroups` trong `modules/settings/domain/navigation.ts`: máy lạnh, cấp khí tươi, máy lọc nước, nhà thông minh) **[app cũ]** vì cả bốn nhóm trong DB cùng `order_index` 0.

**Số liệu thật [đo]:** 4 nhóm (Máy lạnh, Cấp khí tươi thu hồi nhiệt, Máy lọc nước, Nhà thông minh) · 16 danh mục có sản phẩm (59 máy lạnh treo tường, 24 âm trần, 21 giấu trần, 20 áp trần, 18 cấp khí tươi thu hồi nhiệt, ...) · 4 thương hiệu có sản phẩm (Daikin 117, Menred 32, Acis 16, LG 13: cộng 178 sản phẩm xuất bản chưa xóa) và 8 thương hiệu chưa có sản phẩm · 13 loại công trình.

~~**[hỏi 1] Menu lớn (mega menu) trên máy tính và drill-down trên điện thoại** là cách app cũ làm. Giữ, hay đơn giản hóa còn một cấp? Khách của ELC (bên mua thiết bị cho công trình, chủ nhà) chủ yếu vào từ Google/Zalo thẳng tới trang sản phẩm, ít duyệt menu; mega menu tốn công và tốn chiều cao. Đề xuất: giữ mega menu cho **Sản phẩm** (nhiều danh mục nhất), các mục còn lại là liên kết thẳng.~~ *(đã trả lời ở mục 0, 2026-12-08)*
~~**[hỏi 2] Nút hành động trong header:** app cũ chủ ý không đặt hotline hay ô tìm kiếm trong header (ghi chú trong `header/index.tsx`). Có cần nút **Gửi bản vẽ / nhờ báo giá** luôn thấy ở header máy tính (như thanh dính trên điện thoại) không? Đề xuất: có, một nút chính, đồng bộ với `ActionBar` điện thoại.~~ *(đã trả lời ở mục 0, 2026-12-08)*
~~**[hỏi 3] Tìm kiếm:** khách tìm theo **mã model** (121/308 truy vấn GSC tới trang sản phẩm là mã model). Có ô tìm theo mã trong header không? Đề xuất: có, vì đó là hành vi thật, nhưng làm sau (cần tìm kiếm phía máy chủ).~~ *(đã trả lời ở mục 0, 2026-12-08)*

## 3. Menu điện thoại
*(Thay bởi mục 0 và `rules/interaction-motion.md` mục 3: lớp phủ toàn màn hình, không còn sheet bên phải. Đoạn dưới là bản nháp cũ.)*
Nút **Menu** mở sheet bên phải (`MobileNav`, đang ở PR #144, chưa vào `main`). Đề xuất: danh sách 5 mục, mục có menu lớn bấm vào đi sâu một cấp (drill-down như app cũ), nút chính "Gửi bản vẽ / nhờ báo giá" ở đáy sheet.

## 4. Chân trang (khung Public)
**Nội dung [app cũ]:** 5 cột: **Sản phẩm** (4 nhóm) · **Loại hình công trình** (loại công trình) · **Tài nguyên** (Tin tức) · **Công ty** (trang tĩnh không phải chính sách: Giới thiệu, Quy trình thi công lắp đặt; kèm "Thông tin") · **Pháp lý** (3 chính sách: bảo hành, đổi trả và hoàn tiền, thu thập và xử lý dữ liệu cá nhân; cùng nút Cài đặt cookie). Dưới cùng: © năm + tên công ty + liên kết liên hệ (Zalo, Messenger, Facebook, email, điện thoại).
**Chi nhánh [đo, bảng `branches`, đọc 2026-12-07]:** 4 địa điểm: Trụ sở văn phòng, Showroom, Kho hàng, Kho - Bãi kỹ thuật (đều ở TP.HCM, khu An Phú Đông và An Nhơn). **13 loại công trình** từ bảng `project_type`. **Liên hệ [đo]:** điện thoại, Zalo, Messenger, Facebook, email (đều đang bật).
**[hỏi 4] Địa chỉ chi nhánh có hiện ở chân trang không?** App cũ chỉ hiện liên kết liên hệ. Với khách công trình, địa chỉ showroom là bằng chứng uy tín. Đề xuất: hiện **Showroom và Trụ sở** (2 dòng), ẩn kho; dữ liệu từ DB.

## 5. Thành phần toàn site (đứng ngoài trang)
| Thành phần | Có sẵn | Ghi chú |
|---|---|---|
| Skip link | có (v2) | đầu mọi khung |
| Thông báo mất mạng | có (v2) | gắn ở layout gốc |
| Toast | có (v2) | kết quả hành động ngắn |
| Banner đồng ý cookie | chưa | app cũ có `consent-banner`; làm theo quy định, quyết sau |
| Thanh tiến trình chuyển trang | chưa | app cũ có; cân nhắc, không bắt buộc |
| Nút lên đầu trang | chưa | app cũ có `scroll-to-top`; không cần nếu trang ngắn |
| Zalo nổi (floating) | chưa | app cũ dùng modal liên hệ Zalo và thanh nổi trên trang sản phẩm; thay bằng `ActionBar` (đang ở PR #143, chưa vào `main`) |
| Trạng thái 404/500/403/hết phiên/mất mạng | có | `StatusPage` theo khung |

## 6. Việc của khung trong code
1. `app/(public)/layout.tsx` (v2): header + footer + menu lấy dữ liệu DB một lần; trang con không tự chèn.
2. Mỗi khung một layout; trang khai báo ngoại lệ (ẩn thanh dính, đổi header) qua metadata rõ ràng, không CSS rải rác.
3. Khuôn trang sản phẩm mẫu hiện tự render header và footer bên trong nó; khi dựng thật phải chuyển hai thứ này ra layout của khung.
4. CI: mỗi khung có mẫu kiểm (`audit`, `audit-ux`, `audit-env`, `audit-layout`, `audit-dialog`) ở 320/390/820/1440.

## 7. Điều kiện xong của IA khung
Chủ dự án trả lời bốn câu [hỏi] trên; tôi cập nhật tài liệu này, sau đó dựng layout Public thật và qua kiểm CI.
