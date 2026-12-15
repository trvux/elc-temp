# IA brief: đăng nhập (/login, /login/verify, /magic-link) và hồ sơ toàn màn (/form)
Trạng thái: **bản nháp [đề xuất], chờ chủ dự án duyệt** · 2026-12-15. Nhãn: **[app cũ]** lấy từ mã hiện tại · **[đề xuất]** chưa duyệt.

## 1. Loại trang
- Đăng nhập: khung riêng, không header/footer của site **[app cũ]** (`app/(auth)`, `khung-site.md`). `/magic-link` nằm trong khung public.
- Hồ sơ `/form`: khung toàn màn, mỗi lần một câu hỏi, noindex **[app cũ]**.

## 2. Nhiệm vụ của khách
1. Đăng nhập nhanh bằng Google hoặc email (gửi mã 6 số / liên kết) **[app cũ]**.
2. Gửi yêu cầu tư vấn/báo giá, từng bước, đến khi thấy lời xác nhận **[app cũ]**.

## 3. Dữ liệu và hành vi giữ nguyên **[app cũ]**
- Action: Google, gửi mã, xác thực mã, xác thực token ở `#fragment`; điều hướng theo vai (member về `/`, còn lại về `/admin`).
- `/form`: tham số productId, projectId, serviceId, entityName, entityKind, returnTo; GA4 theo bước; Zalo.

## 4. Phân cấp (giao diện mới) [đề xuất]
- Đăng nhập: logo về trang chủ; một h1; một Pane "Đăng nhập" gồm nút Google, dải "hoặc", ô email, nút gửi; lỗi ngay dưới nút, `role="alert"`.
- Nhập mã: h1 "Kiểm tra email của bạn", Pane có ô 6 số, nút xác thực, "Gửi lại mã", "Dùng email khác".
- `/magic-link`: một h1 theo trạng thái (đang vào, không hợp lệ, thất bại); lỗi có nút về `/login`.
- `/form`: [đề xuất] giữ một câu hỏi mỗi màn, nền và chữ theo token (bỏ ảnh nền xanh và chữ trắng cố định), thanh tiến độ, nút Quay lại / Tiếp tục.

## 5. Chưa làm ở lát này
- `/form` còn giao diện cũ: nền ảnh và `text-white` rải ở ~80 chỗ (LeadFormScreen và steps), cần đổi đồng loạt cùng lúc, không làm nửa vời.
