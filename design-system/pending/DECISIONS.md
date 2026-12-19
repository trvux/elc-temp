# Đang chờ chủ dự án quyết (đừng tự quyết thay)
Cập nhật 2026-12-07 (lần 2). Mỗi dòng nói rõ cần chủ dự án làm gì, Claude khuyến nghị gì, và việc gì bị chặn.

## A. Bốn việc chặn tiến độ
| # | Việc | Hiện trạng | Chủ dự án cần | Chặn |
|---|---|---|---|---|
| 1 | ~~Màu brand và màu focus~~ **ĐÃ CHỐT 2026-12-07** | Chủ dự án: "theo như bên Rex". Giao diện đơn sắc (đen/trắng/xám), **màu tím là token focus riêng `#873ac2` (sáng) / `#c989fe` (tối)** đúng số đo từ Rex, kèm nền nhạt 14% cho mục đang chọn; link: chữ ink, gạch chân đổi từ xám sang ink khi hover. Periwinkle đã bỏ | Không còn việc | (đã xong) |
| 2 | **Logo ELC** | **Sếp chốt giữ nguyên màu; chủ dự án: đặt thẳng (không tấm nền) và có thể sẽ làm lại logo.** Hệ thống sẽ đợi logo mới. Với logo hiện tại: mảng xanh `#243F95` mất trên nền tối; dưới 24px bị nhòe. Yêu cầu cho logo mới: xem `assets/logo/README.md` | Khi có logo mới: đưa file SVG (kèm bản đơn sắc, bản kèm chữ, bản cho favicon) | Header, favicon, ảnh chia sẻ |
| 3 | **Nội dung thật** | Số liệu thật từ DB ở dưới. Báo giá mẫu: DB **không có** báo giá nào | Cho một báo giá thật (ẩn tên khách) hoặc chấp nhận dùng ô giữ chỗ "— tr" tới khi có. Quyết số dự án: sửa câu "hàng trăm công trình" hay bổ sung dự án vào DB | Trang vào bản thật, trang dự án |
| 4 | **Thử máy cũ và trong Zalo** | **Đã thử trên iPhone (2026-12-07): Zalo iOS 18.7, Messenger iOS 27.3, Safari: đều 11/11 đạt.** **Android cũ đã giả lập bằng Chromium 102: dự phòng hoạt động, tìm và sửa một lỗi khối đảo màu** (xem `rules/browser-support.md`). Còn thiếu: máy Android thật | Tùy chọn: nhờ một nhân viên Android mở link kiểm; không còn bắt buộc | Dự phòng trình duyệt cũ chưa chứng minh trên engine cũ |

### Số liệu thật từ DB (đọc 2026-12-07, chỉ đọc)
> Lưu ý đã sửa 2026-12-07: số sản phẩm và các số suy ra từ nó (theo danh mục, thương hiệu, có giá) phải đếm với `status = 'published'` VÀ `deleted_at is null`. Bản ghi đầu (195/196) đếm cả sản phẩm đã xóa mềm. Các dòng tin tức, dịch vụ, trang tĩnh, danh mục, thương hiệu, chi nhánh, URL, yêu cầu của khách dưới đây **chưa đo lại** theo điều kiện chưa xóa.
| Mục | Số |
|---|---|
| Dự án | **73 tổng, 72 đang xuất bản** (1 bản nháp), 0 bị xoá |
| Sản phẩm | **178 xuất bản** (đo lại 2026-12-07; 18 đã xóa mềm; con số 196/195 trước đó đếm cả sản phẩm đã xóa mềm) |
| Tin tức | 181 · Dịch vụ 16 · Trang tĩnh 5 · Danh mục 17 · Thương hiệu 12 · Chi nhánh 4 |
| URL trong bảng `urls` | 1.242 (707 redirect) |
| Yêu cầu của khách | 72 (từ 2026-07-06) |
**"Hàng trăm công trình" trên trang giới thiệu không có cơ sở trong DB** (chỉ 72 dự án). Cần sửa câu hoặc bổ sung dữ liệu; đây là việc của ELC, không phải của hệ thiết kế.

**Dữ liệu dự án mỏng:** trong 72 dự án xuất bản, 72 có ảnh (trung bình 2,7, nhiều nhất 17), nhưng diện tích có 0/72, công suất (HP) 3/72, lưu lượng gió 1/72, số tầng 0/72, bảo hành 0/72, lời chứng thực có chữ 0/72, loại khách 0/72. Hậu quả cho IA: trang dự án hiện chỉ dựa được vào ảnh, tiêu đề, tỉnh, năm. Muốn có thẻ thông số thì ELC phải nhập dữ liệu.

### Cách thử trên máy thật (câu 4)
- **Mày có sẵn Android + Zalo** (ảnh chụp chat của mày là Android). Cách thử: Mac và điện thoại cùng Wi-Fi, mở `http://192.168.1.25:3199/kiem-tra-may.html` bằng Chrome, rồi gửi chính link đó vào một cuộc chat Zalo và mở trong Zalo (đó là trình duyệt trong Zalo thật). Trang cho kết quả đạt/thiếu từng tính năng và cho nút sao chép kết quả; chụp màn hình gửi lại.
- **Máy cũ:** dùng dữ liệu GA4 thay cho thiết bị (xem `research/customer-evidence.md`): 9% phiên dưới mức tối thiểu của bộ CSS. Muốn giả lập đúng, Claude cần tải một bản Chromium cũ (Chrome 102) để chạy trên máy này (chờ mày cho phép).
- Hoặc nhờ một nhân viên có Android 10 mở link kiểm trên.

## B. Quyết nhỏ (Claude đề xuất, chủ dự án duyệt hoặc sửa)
5. **Bỏ serif hoàn toàn:** xác nhận. (Đã bỏ.)
6. **Dòng cách tiêu đề 1,22** (đo: dấu chồng tiếng Việt cần ≥ 1,216; Rex dùng 1,06 cho tiếng Anh): chấp nhận, hay chấp nhận rủi ro đụng dấu để chặt hơn (cần ADR)?
7. **Màu trạng thái** (xanh lục, vàng cam, đỏ) và **một loại bóng `shadow-float`** cho lớp nổi.
8. **Màu báo lỗi đổi theo theme** (đậm hơn ở sáng, nhạt hơn ở tối) để đủ AA khi làm chữ.
9. **Ngưỡng hỗ trợ trình duyệt** (ADR 0009): mục tiêu tối ưu cho Chrome/WebView ≥ 111 và Safari ≥ 16.4; máy thấp hơn (tới Chrome 99, Safari 15.4) vẫn phải đọc được và gửi được hồ sơ nhờ bảng màu dự phòng. Chấp nhận?
10. ~~**ADR 0001–0009:** đọc và duyệt~~ **ĐÃ DUYỆT 2026-12-07** (0001–0011; ADR-0008 kèm yêu cầu bổ sung ca bố cục, issue #138).

11b. ~~Luật cân bằng màu 60-30-10~~ **ĐÃ CHỐT 2026-12-07 "theo Rex": ba hàng rào** (trung tính ≥ 75%, ink ≤ 25%, màu ≤ 2%). Xem `rules/color-balance.md`.

## C. Quyết về quy trình
11. **IA theo loại trang, vừa đúng lúc, thí điểm bằng "chi tiết sản phẩm":** đồng ý hay đổi? (Bốn câu của brief đã trả lời 2026-12-07, xem cuối `ia/briefs/chi-tiet-san-pham.md`.)
12. ~~Issue mẹ và GitHub Project~~ **ĐÃ TẠO 2026-12-07:** epic u-huey/elc-temp#111, sub-issue #112–#121, Project https://github.com/users/u-huey/projects/6 (trường: Lát, Tầng, Loại, Hoạt động).

## Việc kỹ thuật còn lại (Claude làm, không cần quyết)
Các thứ trong `GAPS.md` mục "Tạo ngay"; "trang sau" 354ms ở CPU chậm 6x; chuyển chốt chặn thành job CI trong repo thật; gỡ ba bộ icon cũ khi đổi app; favicon đơn giản hóa.


## D. Sau ADR-0012 (2026-12-08): quyết nhỏ còn mở
13. **Hình 404 của ELC.** Rex dùng ba ký tự rơi (không chép). Đề xuất: ống gió tự vẽ ra rồi nối cụt, kèm một câu và ba đường đi tiếp. Chủ dự án chọn hướng khác nếu muốn.
14. **Header ẩn ở màn đầu của trang chủ ELC: mặc định theo ADR-0012 là ẩn** (như Rex, vì hero tự chứa nút "Gửi bản vẽ"); trang trong luôn hiện. Chủ dự án xác nhận hoặc đổi; đảo ngược được bằng một cờ, không cần ADR mới.
15. **Giọng trang pháp lý đơn sắc một cột hẹp (như privacy của Rex):** áp cho chính sách của ELC?
16. **Nguồn tham chiếu cho nhóm sản phẩm và chi tiết sản phẩm** (lưới thẻ, bộ lọc, bảng thông số, form báo giá). Rex không có; cần chọn trang bán hàng kỹ thuật để đo như đã đo Rex.
17. ~~Header: ẩn ở màn đầu hay luôn hiện; menu điện thoại phủ kín hay sheet~~ **ĐÃ CHỐT 2026-12-08 "làm giống Rex"** (ADR-0012): hero ẩn/trượt vào, trang nội dung luôn hiện; menu toàn màn hình.
