# IA brief: admin "Tổng quan" (/admin) [đề xuất]
Trạng thái: **bản nháp, chờ chủ dự án duyệt** · 2026-12-15 · rút từ `ia/page-types.md` và mã hiện tại (`DashboardRex.tsx`). Nhãn: **[app]** mã hiện tại · **[đề xuất]** chưa duyệt.

## 1. Loại trang, ai vào
Admin, trang **tổng quan** (bảng điều khiển, chỉ đọc). Là trang đầu sau đăng nhập. Một `<h1>` "Tổng quan" **[app]**.

## 2. Nhiệm vụ, xếp theo giá trị **[đề xuất]**
1. "Có yêu cầu tư vấn nào đang chờ mình không, chờ bao lâu?"
2. "Tuần này khách liên hệ nhiều hay ít hơn kỳ trước, qua kênh nào?"
3. "Nội dung nào đang thiếu (chưa giá, chưa ảnh, còn nháp, đánh giá chờ duyệt)?"
4. Đi nhanh tới trang quản lý từng loại nội dung.

## 3. Câu hỏi trả lời ngay (không cuộn)
Số yêu cầu trong kỳ so với kỳ trước; yêu cầu chờ xử lý. Trả lời sau khi cuộn: trạng thái, danh mục, xem nhiều, kho nội dung.

## 4. Dữ liệu có sẵn **[app]**
`getDashboardStatsAction` (số lượng, xem nhiều, phân bố danh mục), `getInquiriesAction`, sản phẩm đang bán, dự án và tin nháp, đánh giá. Không thêm nguồn mới.

## 5. Khối (mỗi khối một thông điệp, `Pane`) **[app]**
Yêu cầu tư vấn · Cần xử lý · Yêu cầu theo kênh · Trạng thái yêu cầu · Theo danh mục · Đánh giá mới · Xem nhiều · Cần bổ sung · Kho nội dung. Thứ tự kéo thả, lưu cookie riêng từng người.

## 6. Hành động
Đổi kỳ 7/30/90 ngày, 1 năm (liên kết `?ngay=`, `aria-current` kỳ đang chọn); mở trang quản lý từ từng khối. Không nút sửa dữ liệu tại trang này.

## 7. Trạng thái
Kỳ không có yêu cầu: khối biểu đồ hiện ô trống có lời giải thích (không biểu đồ rỗng). Khối không có dữ liệu thì ẩn (ví dụ "Cần bổ sung" khi mọi thứ đủ). Lỗi tải thống kê: các khối còn lại vẫn hiện.

## 8. SEO/GEO
Không áp dụng: admin, `noindex`, không đổi URL (bảng `urls`).

## 9. Điều hướng và điện thoại
Trong khung `AdminShell`. 390px: các pane xếp một cột, thanh chọn kỳ xuống dòng, không cuộn ngang (`rules/size-overflow.md`). Kéo thả chỉ có trên máy có chuột, thứ tự mặc định vẫn dùng được.
