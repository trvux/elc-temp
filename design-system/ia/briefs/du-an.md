# IA brief: dự án (danh sách `/du-an`, phân khúc `/du-an/[loại]`, chi tiết `/du-an/[slug]`)
Trạng thái: **bản nháp [đề xuất], chờ chủ dự án duyệt** · 2026-12-15. Nhãn: **[app cũ]** lấy từ mã hiện tại · **[đề xuất]** chưa duyệt · **[hỏi]** cần chủ dự án quyết. Chưa đo GA4/GSC riêng cho nhóm trang này.

## 1. Loại trang, ai vào
Cùng đường dẫn `/du-an/[slug]`, slug tra bằng bảng URL ra một trong hai **[app cũ]**: **phân khúc** (loại công trình, dùng lại khuôn danh sách) hoặc **dự án** (trang chi tiết). `/du-an` là danh sách tất cả.
Khách là bên cân nhắc thuê ELC: xem công trình giống nhà mình để tin năng lực, rồi gửi bản vẽ. Dự án là **bằng chứng**, không phải hàng để mua.

## 2. Nhiệm vụ của khách
1. Tìm công trình cùng loại (biệt thự, văn phòng, nhà hàng...) và cùng hệ thống.
2. Xem thông tin cụ thể (địa điểm, công suất, thiết bị, thời gian, bảo hành) để so với nhu cầu.
3. Chuyển sang hành động: gửi bản vẽ (thanh `ProjectLeadFloatingBar` giữ nguyên).

## 3. Phân cấp nội dung [đề xuất]
**Danh sách / phân khúc:** breadcrumb, `<h1>` + một câu giới thiệu (+ ảnh phân khúc nếu có) → bộ lọc (cột trái trên máy tính, nút "Lọc" mở ngăn trên điện thoại) | lưới thẻ (ảnh 16:9, tên, nhãn "Nổi bật") → mô tả dài của phân khúc (sau lưới, để dự án lên trước) **[app cũ]**.
**Chi tiết:** `<h1>` tên, danh mục, chia sẻ, ảnh bìa → "Thông tin dự án" (`<dl>` từ cột có kiểu, chỉ hiện khi có) → nội dung bài → ảnh thêm → dự án trước/sau → dự án liên quan (3, cùng loại, nổi bật trước).

## 4. Lọc và tìm [app cũ]
Tham số `category`, `service`, `search`, `condition` (phân khúc có `?` lọc vẫn cùng đường dẫn). Giữ nguyên hành vi, URL và canonical; không đổi bảng URL.

## 5. Trạng thái
Rỗng sau lọc: "Chưa có dự án phù hợp" + nút "Xóa tất cả bộ lọc" về URL sạch. Lỗi tải dữ liệu: danh sách rỗng (hành vi cũ) **[hỏi]**: có cần `ErrorState` có thử lại không.

## 6. SEO và GEO
Một `<h1>`; JSON-LD `ItemList` (danh sách), `Project` + `WebPage` (chi tiết), `BreadcrumbList`; canonical và metadata giữ nguyên. Không đổi URL, redirect hay slug.

## 7. Câu hỏi cho chủ dự án
1. Ngôn từ khối "Danh mục: ..." ở chi tiết có đổi thành "Loại công trình" không?
2. Thêm dải "Gửi bản vẽ" cuối chi tiết (hiện chỉ có thanh nổi)?
3. Lọc kiểu cột trái như sản phẩm, hay chỉ chip loại công trình phía trên lưới (ít bộ lọc hơn, vì chỉ có 3 nhóm)?
4. Thẻ dự án có hiện địa điểm và công suất ngoài tên không (cần dữ liệu `facts` đủ)?

## 8. Tiêu chí hoàn thành (nháp)
- **AC1** Một `<h1>`, đủ landmark (`main`, `aside` bộ lọc có tên, `nav` trước/sau), không cuộn ngang ở 390px.
- **AC2** Mỗi thẻ là một liên kết `/du-an/<slug>`; lọc không ra kết quả thì có nút xóa bộ lọc.
- **AC3** JSON-LD và canonical giống bản cũ; cookie `public_ui=old` vẫn ra giao diện cũ.
