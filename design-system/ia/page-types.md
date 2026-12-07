# Loại trang của ELC (rút từ route thật của app hiện tại, 2026-12-07)
Hơn 40 route nhưng chỉ khoảng **12 loại trang**. IA và bố cục được làm **theo loại**, không theo từng trang: làm xong một loại thì mọi trang cùng loại dùng chung.

## Public
| Loại | Route hiện tại | Dữ liệu | Ghi chú |
|---|---|---|---|
| Trang chủ | `/` | nội dung cố định + vài khối lấy từ DB | đã có bố cục thử (v2) |
| Hub sản phẩm | `/san-pham` | nhóm sản phẩm | trang điều hướng (lưới 4 nhóm), KHÔNG phải danh sách có lọc. Xem `briefs/nhom-san-pham.md` |
| Danh sách sản phẩm | `/san-pham/[nhóm\|danh mục\|thương hiệu]` | products theo nhóm/danh mục/thương hiệu | cùng đường dẫn với sản phẩm, tra bằng bảng URL; có lọc (brand, giá, thuộc tính); URL có tham số lọc canonical + noindex |
| Danh sách khác | `/dich-vu`, `/du-an`, `/tin-tuc`, `/thong-tin` | bảng tương ứng | **chưa kiểm** có cùng một khung hay không (bản ghi trước ghi 5 route cùng khung: chưa đúng với `/san-pham`) |
| **Chi tiết sản phẩm** | `/san-pham/[slug]` | products + thuộc tính + thương hiệu + danh mục | khách hỏi theo mã model; 178 sản phẩm (đo lại 2026-12-07); GA4: `view_item` nhiều nhất |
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


## Khung (shell)
Bốn khung bọc ngoài `<main>`: Public, Đăng nhập, Toàn màn, Admin. Xem `khung-site.md` (IA khung, quyết một lần trước IA từng trang).
