# IA brief: Dịch vụ (`/dich-vu` và `/dich-vu/[slug]`)
Trạng thái: **bản nháp ngắn, chờ chủ dự án duyệt** · 2026-12-15 · người viết: Claude (worker S, #115). Nhãn: **[code]** rút từ mã hiện tại · **[đề xuất]** Claude đặt, chưa duyệt · **[hỏi]** cần chủ dự án quyết. Chưa đo GA4/GSC riêng cho trang dịch vụ.

## 1. Loại trang
- **Hub `/dich-vu`**: trang điều hướng, chia **hai mảng** theo `SERVICE_LINES`: "Thi công hệ thống" (điều hòa trung tâm VRV, cấp gió tươi, lắp máy lạnh) và "Dịch vụ máy lạnh" (vệ sinh, sửa chữa, thu cũ đổi mới, cho thuê). Mỗi mảng một khối, mỗi dịch vụ một thẻ. **[code]**
- **Chi tiết `/dich-vu/[slug]`**: bài đọc của một dịch vụ. Không có giá: mọi hành động mở cuộc trò chuyện Zalo (tin soạn sẵn kèm các dòng nhân viên cần để báo giá), hoặc form "Yêu cầu tư vấn". **[code]**
- Chỉ dịch vụ `isPublished` có trang; còn lại 404 theo luật routing. Không đổi URL, redirect, slug.

## 2. Nhiệm vụ của khách, xếp theo giá trị [đề xuất]
1. Chủ công trình/nhà thầu cần **thi công hệ thống**: biết ELC có làm đúng loại việc này không, rồi xin khảo sát và báo giá.
2. Chủ nhà cần **việc nhanh trên máy có sẵn** (vệ sinh, sửa): chọn đúng việc rồi đặt lịch.
3. Người tra cứu (GEO/AI): cần câu trả lời trích được: dịch vụ là gì, ai làm, khu vực, hỏi đáp.

## 3. Phân cấp nội dung
**Hub:** (1) đầu trang: đường dẫn, `<h1>` "Dịch vụ điều hòa và thông gió", một câu. (2) Mỗi mảng một Pane `<h2>` + một câu giới thiệu + lưới thẻ (`<h3>` tên, ảnh, một câu, nhãn, nút Zalo). Mảng thi công đứng trước. Rỗng: câu báo + liên kết "Gửi bản vẽ".
**Chi tiết:** (1) đầu trang: đường dẫn, nhãn mảng (mono), `<h1>` tên, một câu, nút Zalo + "Yêu cầu tư vấn". (2) Ảnh chính có chú thích. (3) "Kèm theo dịch vụ" (nhãn của dịch vụ, theo dữ liệu, không viết cứng). (4) Bài viết đầy đủ + ngày cập nhật (không gập: trang này là tài liệu đọc). (5) Hỏi đáp (`<details>`, câu trả lời nằm trong HTML). (6) Khối cuối: danh sách điều cần gửi sẵn + hai nút. (7) Người đại diện ELC. (8) Dịch vụ liên quan (cùng mảng, tối đa 3). Khối nào không có dữ liệu thì không vẽ.

## 4. Hành động và sự kiện **[code, giữ nguyên]**
`click_zalo`/`qualify_lead` theo `ctaPlacement`: `hub-card`, `related-card`, `detail-hero`, `detail-closing`. `TrackView` (entityType service). Form: `LeadForm` kiểu `service`.

## 5. SEO và GEO **[code, giữ nguyên]**
Hub: title/description riêng, canonical, JSON-LD `ItemList` theo thứ tự trang, `BreadcrumbList`. Chi tiết: metadata theo `metaTitle/metaDescription`, OG/Twitter, canonical; JSON-LD `WebPage`, `Service`, `FAQPage` (khi có hỏi đáp), `Person` (giám đốc), `BreadcrumbList`. Một `<h1>`; `<h2>` cho từng khối.

## 6. Trạng thái
Rỗng (hub): "Hiện tại chưa có dịch vụ nào được đăng tải" kèm bước tiếp. Thiếu ảnh: thẻ dùng ảnh thay thế `/placeholder.png`; trang chi tiết bỏ khối ảnh. Thiếu mô tả/nhãn/hỏi đáp/liên quan: bỏ khối, không hiện "—".

## 7. Khối dùng lại và thiếu
Có: `Pane`, `MonoLabel`, `ui/badge`, `ui/breadcrumb`. **Thiếu (lane dựng riêng ở `shared/components/rex/service/`, ghi GAP):** (a) `Breadcrumb` ở patterns (brief khác ghi PR #143); (b) pane đầu trang con có `<h1>`; (c) thẻ dịch vụ/thẻ nội dung có ảnh; (d) hỏi đáp gập theo pattern (đang dùng `<details>` trần).

## 8. Câu hỏi cho chủ dự án
1. **[hỏi]** Hub có cần ô "Gửi bản vẽ" riêng cho mảng thi công (khách công trình), hay chỉ nút Zalo trên từng thẻ?
2. **[hỏi]** Trang chi tiết: khối "Người đại diện ELC" đặt trước hay sau hỏi đáp?
3. **[hỏi]** Có thêm trang dịch vụ theo khu vực (`/dich-vu/[slug]/[locationSlug]`, thẻ đã chừa) hay không? Chưa có route.

## 9. Tiêu chí hoàn thành (AC)
- **AC1** Hub và chi tiết đều có đúng một `<h1>`, không cuộn ngang ở 390px, sáng và tối.
- **AC2** Giữ nguyên metadata, JSON-LD, canonical, `ctaPlacement` và `TrackView`; không URL nào đổi.
- **AC3** Cookie `public_ui=old` vẫn trả giao diện cũ.
