# IA brief: tin tức, thông tin, trang tĩnh (bài viết)
Trạng thái: **bản nháp [đề xuất], chờ ngồi bàn với chủ dự án** · 2026-12-15 · người viết: Claude (worker N). Nhãn: **[app cũ]** lấy từ mã hiện tại · **[đề xuất]** chưa duyệt · **[hỏi]** cần chủ dự án quyết. Chưa đo GA4/GSC riêng cho nhóm này.

## 1. Năm route, ba khuôn
| Route | Dữ liệu | Khuôn |
|---|---|---|
| `/tin-tuc` | bảng news đã đăng, mới nhất trước | danh sách bài |
| `/tin-tuc/[slug]` | news + FAQ + sản phẩm khớp tên + bài liên quan | bài viết |
| `/thong-tin` | pages đã đăng + branches đã đăng | hub liên kết |
| `/thong-tin/[slug]` | một branch (cơ sở) | chi tiết cơ sở |
| `/[slug]` | một page (chính sách, giới thiệu) | bài viết (không FAQ, không liên quan) |
Slug do bảng `urls` quyết; giao diện không đổi URL.

## 2. Khách làm gì **[đề xuất]**
1. Đọc một bài kỹ thuật/hướng dẫn (đến từ Google), rồi đi tiếp sang sản phẩm hoặc gửi bản vẽ.
2. Tìm chính sách (bảo hành, đổi trả) và địa chỉ, số điện thoại cơ sở gần nhất.

## 3. Phân cấp nội dung
**Danh sách tin tức:** h1 "Tin tức" + một câu; một pane "Bài mới nhất"; mỗi dòng: ngày (mono), tiêu đề (tối đa 2 dòng), tóm tắt, ảnh nhỏ bên phải. Trống: "Chưa có tin tức nào. Bài mới sẽ hiện ở đây."
**Bài viết:** đường dẫn; một pane: liên kết quay lại, ngày + chia sẻ, h1, thân bài (cột đọc rộng 2xl); sau đó pane Hỏi đáp (nếu có), Sản phẩm liên quan (nếu khớp), Bài viết liên quan (3 bài). JSON-LD Article và FAQPage giữ nguyên **[app cũ]**.
**Thông tin:** h1 "Thông tin về ELC"; pane "Giới thiệu và chính sách" (danh sách liên kết); pane "Cơ sở" (tên, địa chỉ, điện thoại, Zalo, ảnh nhỏ). Mỗi cơ sở có `id` = slug để cuộn tới từ `/thong-tin/[slug]` cũ **[app cũ]**.
**Chi tiết cơ sở:** h1 tên; ảnh; địa chỉ, điện thoại, email dạng danh sách định nghĩa; bản đồ nhúng; mô tả. JSON-LD LocalBusiness giữ nguyên.
**Trang tĩnh:** như bài viết, ngày là ngày tạo trang **[app cũ]**.

## 4. Quyết định cần hỏi
1. **[hỏi]** Trang tĩnh có cần hiện ngày không (chính sách thường không cần)? Mã cũ luôn hiện, giữ nguyên.
2. **[hỏi]** Danh sách tin có phân trang/lọc theo chủ đề khi số bài tăng (hiện tải hết)?
3. **[hỏi]** Cuối bài có dải "Gửi bản vẽ" (hành động chính của ELC) không? Đề xuất: có, khi có `CtaBand` trong patterns.
4. **[hỏi]** Sản phẩm liên quan trong bài còn dùng thẻ sản phẩm cũ; cần thẻ sản phẩm của FE mới (lane sản phẩm).

## 5. Trạng thái
Rỗng: nói đang trống + bước tiếp (giọng văn mục 7 `rules/voice.md`). Lỗi tải dữ liệu: giữ hành vi cũ (ném lỗi, `error.tsx` của nhóm public bắt). Slug không có hoặc chưa đăng: 404 (giữ nguyên).

## 6. SEO
Một `<h1>`; metadata, canonical, JSON-LD không đổi; ngày dùng `<time datetime>`; bài nằm trong `<article>`; bản đồ có `title`; ảnh có `alt`.

## 7. Tiêu chí hoàn thành (nháp)
- Ở 390px không cuộn ngang; h1 và ngày thấy ngay trong màn đầu của bài.
- Giữ nguyên URL, metadata, JSON-LD, GA4 (ma trận routing không đổi).
- Sáng và tối đều đọc được (tương phản theo `a11y-contrast.md`).
