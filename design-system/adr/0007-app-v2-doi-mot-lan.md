# ADR-0007: App mới `v2/`, đổi một lần cho cả public và admin
- **Trạng thái:** Accepted (chủ dự án, 2026-12-07). **Hướng đi đã đổi:** từ 2026-12-11 giao diện mới đặt cạnh bản cũ (`shared/components/rex/`, cookie, merge từng trang; elc-temp#171). `v2/` đóng băng từ 2026-12-08. Xem ADR-0019.
## Quyết định
App Next mới ở `v2/` trong elc-temp (`shadcn create`, Base UI, bun). App cũ chạy production tới khi xong lát R4; public và admin đổi cùng lúc, không chạy hai app song song. Giữ nguyên `proxy.ts` và `shared/lib/routing`; không đụng `app/` cũ trong khi routing 1.5/1.6 đang chạy.
## Lý do
Đưa token cũ và mới vào cùng `globals.css` làm chúng đè nhau và đồ cũ lọt sang hệ mới; chạy hai app theo đường dẫn phạm luật "một nguồn sự thật" của routing (cần ADR routing).
## Hệ quả
Bản thử ở subdomain có noindex và mật khẩu. Đổi app kèm ma trận URL không lệch, Lighthouse không kém, lệnh quay lại.
