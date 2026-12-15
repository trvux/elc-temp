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
- `/form`: giữ một câu hỏi mỗi màn **[app cũ]**; nền `bg-background`, chữ `text-foreground` / `text-muted-foreground`, viền `border-border` **[đề xuất]**. Thanh tiến độ ở đầu (`role="progressbar"`), `header` có nút Đóng (vùng bấm 44px) và "bước / tổng", chân có Quay lại (outline) và Tiếp tục (nút chính). Chip chọn: viền token, được chọn thì `bg-primary`. Lỗi dùng `text-destructive`. Icon Lucide.

## 5. Đã làm ở lát này
- `/form` bỏ ảnh nền xanh, `text-white`, `drop-shadow`, màu thẳng, icon Phosphor ở LeadFormScreen và các bước (steps/). Không còn nhánh cũ: giao diện này thay hẳn bản cũ, không theo cookie `public_ui` (khung toàn màn không có vỏ site).
- Chưa kiểm bằng ảnh chụp 390/820/1280 (không chạy được trình duyệt trong lane này).
