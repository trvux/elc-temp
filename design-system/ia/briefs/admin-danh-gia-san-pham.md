# IA brief: admin "Đánh giá sản phẩm" (danh sách chỉ đọc + chi tiết)
Trạng thái: **nháp, chờ chủ dự án duyệt trước khi dựng** · 2026-12-12 · người viết: Claude · issue elc-temp#232 (thuộc #171). Nhãn: **[API]** hợp đồng elc-go · **[app cũ]** mã hiện tại · **[đề xuất]** chưa duyệt · **[hỏi]** cần quyết.

## 1. Loại trang, ai vào
Admin, khuôn **Danh sách** (thanh lọc · bảng · chi tiết), như Kênh liên hệ và Yêu cầu tư vấn. Route giữ `/admin/reviews` (không đổi URL). Nhân viên vào từ mục "Đánh giá sản phẩm" nhóm Yêu cầu. Trang chỉ đọc **[app cũ]**: không có nút ẩn/hiện hay xoá.

## 2. Nhiệm vụ, xếp theo giá trị
1. Xem đánh giá mới khách gửi, và liên hệ lại khi cần (cần số điện thoại).
2. Tìm đánh giá của một khách hoặc một sản phẩm.
3. Soát đánh giá thấp (1–2 sao) để xử lý.

## 3. Trả lời ngay (không cuộn)
Có đánh giá mới không (xếp mới nhất trước)? Ai gửi, mấy sao, về sản phẩm nào.

## 4. Dữ liệu **[API]** `GET /admin/reviews` (limit, offset)
`id, rating (1–5), comment, reviewerName, reviewerPhone|null, productId|null, productName|null, productSlug|null, isPublished, createdAt`. Bản cũ tải một lần rồi lọc ở trình duyệt **[app cũ]**; số lượng thật chưa đo **[hỏi 1]**.

## 5. Phân cấp (mỗi khối một thông điệp)
1. Tiêu đề + dòng tóm tắt: "N đánh giá" (và số đang ẩn nếu có).
2. Thanh lọc: tìm theo tên khách/sản phẩm (`?q=`), số sao, trạng thái (Hiển thị/Đã ẩn). Mọi bộ lọc trên URL.
3. Bảng: ngày gửi, họ tên, sao, sản phẩm (liên kết sang sản phẩm), trạng thái. Điện thoại: hàng xuống dòng, không cắt. Số điện thoại **không** để ở bảng, chỉ ở chi tiết (dữ liệu cá nhân).
4. Chi tiết mở theo `?id=` (`RowDetail`: Drawer điện thoại, Sheet máy tính): họ tên, số điện thoại (bấm gọi), sao, nội dung nguyên văn, sản phẩm, trạng thái, ngày gửi.

## 6. Hành động
Chỉ điều hướng/xem: mở chi tiết, sang sản phẩm, gọi điện. Không sửa/xoá. Không GA4.

## 7. Trạng thái
Đang tải (skeleton) · lỗi tải (có nút thử lại) · chưa có đánh giá ("Chưa có đánh giá nào. Đánh giá khách gửi từ trang sản phẩm sẽ hiện ở đây.") · không khớp bộ lọc (khác rỗng, có "Bỏ mọi bộ lọc") · bình thường.

## 8–9. SEO, điều hướng
Admin, noindex, không đổi URL. Trong `AdminShell`; phân trang theo `PAGE_SIZE` như các trang cùng khuôn.

## 10. Thành phần
Có: `Pane`/section, `DataTable`-mẫu của contact-table, `RowDetail`, `Badge`, `Empty`, `Skeleton`. Sao: **[hỏi 2]** hiện sao bằng gì (`StarRating` cũ ở `shared/components/ui`, chưa có bản Rex; icon phải là Lucide). Nếu chưa có thì ghi `GAPS.md` và dừng; đề xuất hiện "4/5" bằng chữ mono kèm icon Star Lucide, không dựng thành phần mới.

## 11. AC
- Given có đánh giá, Then bảng xếp mới nhất trước, lọc theo tên/sao/trạng thái đúng và giữ trên URL.
- Given bấm một dòng, Then chi tiết mở, có số điện thoại; đóng thì về danh sách.
- Given 0 đánh giá / không khớp lọc / lỗi API, Then đúng trạng thái ở mục 7.
- Công tắc tắt thì trang cũ y nguyên; vai không có quyền bị API chặn như cũ.
- Ảnh 390/820/1280 sáng + tối, không tràn ngang.

## Câu hỏi cho chủ dự án
1. Có bao nhiêu đánh giá hiện tại? (quyết tải hết hay phân trang phía máy chủ.) Đề xuất: tải hết, lọc ở Next như Kênh liên hệ, nếu dưới vài trăm.
2. Hiện sao thế nào? Đề xuất như mục 10.
3. Thêm lọc "1–2 sao" nhanh cho việc soát đánh giá thấp? Đề xuất: có (chip lọc theo sao).

## Bố cục rút từ nhiệm vụ nào
Bảng mới nhất trước ← nhiệm vụ 1; ô tìm ← nhiệm vụ 2; lọc theo sao ← nhiệm vụ 3; điện thoại chỉ ở chi tiết ← bảo vệ dữ liệu cá nhân.
