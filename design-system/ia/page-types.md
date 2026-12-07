# Loại trang của ELC (rút từ route thật của app hiện tại, 2026-12-07)
Hơn 40 route nhưng chỉ khoảng **12 loại trang**. IA và bố cục được làm **theo loại**, không theo từng trang: làm xong một loại thì mọi trang cùng loại dùng chung.

## Public
| Loại | Route hiện tại | Dữ liệu | Ghi chú |
|---|---|---|---|
| Trang chủ | `/` | nội dung cố định + vài khối lấy từ DB | đã có bố cục thử (v2) |
| Danh sách | `/san-pham`, `/dich-vu`, `/du-an`, `/tin-tuc`, `/thong-tin` | bảng tương ứng | 5 route, cùng một khung |
| **Chi tiết sản phẩm** | `/san-pham/[slug]` | products + thuộc tính + thương hiệu + danh mục | khách hỏi theo mã model; ~170 sản phẩm; GA4: `view_item` nhiều nhất |
| Chi tiết dịch vụ | `/dich-vu/[slug]` | services + `brief_fields` | dẫn tới hồ sơ báo giá |
| Chi tiết dự án | `/du-an/[slug]` | projects | bằng chứng cho khách dự án |
| Bài viết | `/tin-tuc/[slug]`, `/thong-tin/[slug]` | news / pages (rich-text) | `Prose`; SEO/GEO quan trọng |
| Trang tĩnh | `/[slug]` | pages | |
| Nhận hồ sơ (toàn màn) | `/form` | inquiries + file đính kèm | đã có GA4 events |
| Đăng nhập | `/login`, `/login/verify`, `/magic-link` | | |

## Admin (khoảng 22 mục, cùng vài khuôn)
| Loại | Ví dụ | Ghi chú |
|---|---|---|
| Tổng quan | `/admin` | |
| Danh sách CRUD | products, categories, brands, services, projects, news, pages, reviews, branches... | một khuôn bảng chung (xem GAPS) |
| Biểu mẫu chi tiết | `products/[id]`, `products/new`... | form dài, nhiều nhóm |
| Hộp thư yêu cầu | `inquiries`, `contacts` | trạng thái new/contacted/converted/closed, xuất Excel |
| Công cụ kỹ thuật | `redirects`, `urls`, `search-terms`, `hp-pages` | liên quan routing, không đổi hành vi |
