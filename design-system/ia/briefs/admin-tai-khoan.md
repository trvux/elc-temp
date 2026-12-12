# IA brief: admin "Tài khoản"
Trạng thái: **đã duyệt 2026-12-12 (chủ dự án: "e2e pass thì merge", nhận đề xuất)** · 2026-12-12 · issue elc-temp#235 (thuộc #171) · **Rủi ro Lớn** (auth). Nhãn: **[app cũ]** mã hiện tại · **[đề xuất]** · **[hỏi]**.

## 1. Loại trang
Admin, trang **biểu mẫu một người** (không phải danh sách). Route giữ `/admin/account`. Mọi nhân viên có vai trò ngoài `member` vào từ menu người dùng và mục "Tài khoản".
## 2. Nhiệm vụ
1. Sửa tên hiển thị, email, ảnh đại diện **[app cũ]**. 2. Gắn hoặc huỷ Zalo nhận thông báo (nhân viên: thông báo yêu cầu mới; admin: thêm cảnh báo hệ thống) **[app cũ, #104]**.
## 3. Trả lời ngay
Mình đang đăng nhập là ai (ảnh, tên, vai trò)? Zalo của mình đã gắn chưa?
## 4. Dữ liệu
`AuthUser` (name, email, avatarUrl, role) và `GET /admin/zalo/link` (linked, displayName). Ảnh tải qua `uploadImageFile` (webp). Không đổi API.
## 5. Phân cấp
1. Đầu trang: tiêu đề "Tài khoản của tôi", vai trò (nhãn). 2. `Pane` "Thông tin cá nhân": ảnh + tên + email + nút Lưu (chỉ bật khi có thay đổi, `SaveStatus`). 3. `Pane` "Nhận thông báo Zalo": đúng các bước hiện có (chưa gắn → mã + mở Zalo → đang chờ → đã gắn → huỷ), giữ nguyên hành vi và đồng hồ đếm ngược.
## 6. Hành động
Lưu hồ sơ, tải ảnh, tạo mã/kiểm/huỷ mã/huỷ gắn Zalo. Không có hành động mới.
## 7. Trạng thái
Lưu (đang lưu, đã lưu, lỗi gắn vào ô, `ErrorSummary`), tải ảnh (đang tải, lỗi), Zalo (6 trạng thái hiện có, mã hết hạn, lỗi từng mã HTTP). Giữ nguyên thông báo lỗi cố định.
## 10. Thành phần
Có: `Pane`, `Field`/`Input` (rex/ui), `Avatar`, `Button`, `Spinner`, `SaveStatus` (v2/patterns). **[hỏi 1]** Tải ảnh: bản Rex chưa có `UploadRow` ở `shared/components/rex`; đề xuất nút "Đổi ảnh" dùng `Button` + input file ẩn như cũ, không dựng thành phần mới.
## 11. AC
- Sửa tên/email/ảnh rồi Lưu cho kết quả y như cũ (cùng action, cùng kiểm hợp lệ).
- Mọi bước Zalo y như cũ: test `ZaloLinkSection.test.tsx` và `account-page-zalo.test.tsx` vẫn xanh, thêm test cho bản Rex.
- Công tắc tắt: trang cũ nguyên. Ảnh 390/820/1280 sáng+tối; bàn phím ảo không che ô (bài học Drawer).
## Câu hỏi
1. Như mục 10 (nút đổi ảnh). 2. Tách phần Zalo thành thành phần dùng chung `ZaloLinkPane` hay giữ `ZaloLinkSection` và chỉ đổi vỏ? Đề xuất: **giữ logic, chỉ đổi vỏ** (đây là phần có nhiều test và đồng hồ; đổi ít nhất có thể).
## Bố cục rút từ nhiệm vụ nào
Hồ sơ trước ← nhiệm vụ 1 (hay dùng nhất); Zalo sau ← nhiệm vụ 2.
