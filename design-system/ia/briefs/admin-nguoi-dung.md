# IA brief: admin "Quản lý người dùng"
Trạng thái: **đã duyệt 2026-12-12 (chủ dự án: "e2e pass thì merge", nhận đề xuất)** · 2026-12-12 · issue elc-temp#236 (thuộc #171) · **Rủi ro Lớn** (quyền truy cập).

## 1. Loại trang
Admin, khuôn **Danh sách** (lọc · bảng · hành động dòng). Route giữ `/admin/users`. Chỉ `admin` và `super_admin`; vai `user` bị chuyển về `/admin` như cũ **[app cũ]**.
## 2. Nhiệm vụ
1. Cấp quyền: nâng một thành viên (đã đăng nhập Google/magic link, vai `member`) lên nhân viên hoặc admin. 2. Khoá hoặc mở khoá tài khoản (ví dụ người đã nghỉ việc). 3. Xem ai có quyền gì.
## 3. Trả lời ngay
Ai đang là admin/nhân viên? Có tài khoản nào đang bị khoá không?
## 4. Dữ liệu
`GET /admin/users` (id, name, email, avatarUrl, role, status active|disabled); `PATCH /admin/users/{id}` đổi vai trò hoặc trạng thái. Không đổi API.
## 5. Phân cấp
1. Tiêu đề + tóm tắt "N tài khoản, M nhân viên/admin, K đang khoá". 2. Lọc: chip theo vai trò (Tất cả · Thành viên · Nhân viên · Quản trị · Đã khoá) có số đếm + ô tìm tên/email (`?q=`). 3. Bảng: tên (+ email), vai trò, trạng thái. Điện thoại: `Item` hai dòng. 4. Chi tiết/hành động mở theo `?id=` (`RowDetail`): đổi vai trò (`Select`), khoá/mở khoá. Khoá luôn có `AlertDialog` xác nhận như cũ. Dòng của chính mình: **không** cho đổi vai trò hay khoá (giữ hành vi cũ **[app cũ]**).
## 6. Hành động
Đổi vai trò (hiệu lực ngay, hiện "Đã lưu"), khoá (xác nhận), mở khoá. Không xoá tài khoản.
## 7. Trạng thái
Đang tải, lỗi tải (thử lại), 0 tài khoản/không khớp lọc, đang lưu/lỗi lưu từng dòng (thông báo cố định, không lộ chi tiết máy chủ), bị 403 thì về trang 403.
## 10. Thành phần
Có: `DataTable`, `RowDetail`, `Select`/`NativeSelect`, `AlertDialog`, `Badge`, `FilterSelect`. Không thiếu.
## 11. AC
- Đổi vai trò và khoá/mở khoá cho kết quả y như cũ; có xác nhận khi khoá; không tự đổi/khoá mình.
- Vai `user` không vào được. Công tắc tắt: trang cũ nguyên. Ảnh 390/820/1280 sáng+tối.
## Câu hỏi
1. **Super_admin có được đổi vai trò admin khác không, và admin có được nâng người khác lên admin không?** Hiện tại UI cũ cho theo quyền Go quyết; đề xuất giữ đúng như cũ, không thêm luật ở FE.
2. Hiện số tài khoản ở mục tóm tắt: có cần không? Đề xuất: có.
## Bố cục rút từ nhiệm vụ nào
Lọc theo vai trò ← nhiệm vụ 3; chi tiết có hành động ← nhiệm vụ 1–2; xác nhận khoá ← việc khó hoàn tác về mặt vận hành.
