# IA brief: admin "Ai nhận cảnh báo" (trang xem chỉ đọc)
Trạng thái: **đã duyệt 2026-12-12 (chủ dự án trả "ok", nhận cả ba đề xuất: so email ở FE, tạo Alert trước, route riêng /admin/canh-bao)** · 2026-12-12 · người viết: Claude · issue elc-temp#209 (thuộc #111). Nhãn: **[API]** hợp đồng thật của elc-go · **[app cũ]** mã hiện tại · **[đề xuất]** chưa duyệt · **[hỏi]** cần chủ dự án quyết.

## 1. Loại trang, ai vào, từ đâu
Admin, trang **xem chỉ đọc** (không phải bảng CRUD). Chỉ `admin` và `super_admin` thấy. Vào từ menu admin, khu "Cảnh báo", cạnh mục "Nhận cảnh báo Zalo" (#104). Mục gắn Zalo hiện là khối `ZaloLinkSection` trong `account/page.tsx` **[app cũ]**, chưa có route riêng.

## 2. Nhiệm vụ, xếp theo giá trị
1. Admin mới/kế nhiệm: "ai đang nhận cảnh báo, vì sao?"
2. Admin đang kiểm: "mình có nhận không, nếu không thì làm gì?"
3. Sự cố: "cảnh báo có tới ai không?"
Bằng chứng: chưa có chỗ nào trong admin trả lời được (issue #209). Không có số liệu GA4 (trang nội bộ).

## 3. Câu hỏi trả lời ngay (không cuộn)
Mỗi kênh có ai nhận không? Mình có trong danh sách không? Trả lời sau (cuộn): cách thêm/bớt người.

## 4. Dữ liệu có sẵn **[API]** `GET /admin/alerts/recipients` (elc-go#125, #128; chưa lên production)
`{ email: {configured, recipients:[{name, detail?, reason}]}, zalo: {...} }`
- `reason` email: `env` (ADMIN_EMAILS) hoặc `account` (admin trong DB). Zalo: `env` hoặc `linked` (admin tự gắn).
- Zalo `linked`: `name` = tên tài khoản, `detail` = 4 ký tự cuối chat id (đã che). Zalo `env`: `name` đã che, không có `detail`.
- Không có dữ liệu "cảnh báo gồm sự kiện nào": **không viết** (hỏi ELC nếu muốn).
- Lưu ý vận hành: sau khi deploy elc-go, email mọi admin/super_admin đang hoạt động bắt đầu nhận cảnh báo.
- "Mình có trong danh sách không" cần so với tài khoản đang đăng nhập; API chưa trả cờ `isMe`. **[hỏi 1]**

## 5. Phân cấp nội dung (mỗi khối một thông điệp)
1. **Tóm tắt trạng thái** (đầu trang): "Email: N người. Zalo: M người." Kênh `configured:false` hoặc 0 người thì hiện **cảnh báo nổi bật**, hai câu khác nhau: "Kênh này chưa được cấu hình trên máy chủ" và "Chưa có ai nhận". Bắt buộc.
2. **Hai khối kênh** (`Pane` x2: Email, Zalo): mỗi người một `Row`: tên (+ `detail` mono nếu có) và nhãn lý do: `Vai trò admin` (account) · `Cấu hình máy chủ` (env) · `Tự gắn Zalo` (linked). Nhãn xuống dòng, không tràn. Bắt buộc.
3. **"Muốn thêm hoặc bớt người?"** (viết bằng lời, theo lý do): Vai trò admin → đổi ở Tài khoản; Tự gắn Zalo → người đó gắn ở "Nhận cảnh báo Zalo" (liên kết sang); Cấu hình máy chủ → người quản trị máy chủ sửa file cấu hình, **không có nút**. Không bịa quy trình khác. Bắt buộc.

## 6. Hành động
Chỉ điều hướng: sang Tài khoản, sang Nhận cảnh báo Zalo. Không nút sửa/xoá. Không sự kiện GA4.

## 7. Trạng thái (`states`)
Đang tải ("Đang tải danh sách", skeleton) · lỗi tải 401/403/5xx có nút "Thử lại" (403 dùng trang 403) · 0 người (cảnh báo) · chưa cấu hình (cảnh báo) · bình thường. Hai kênh độc lập: kênh này lỗi cấu hình không làm kênh kia mất.

## 8. SEO/GEO
Không áp dụng: admin, `noindex`, không đổi URL (bảng `urls`).

## 9. Điều hướng
Trong khung Admin (`AdminShell`). Lên: menu admin. Ngang: Tài khoản, Nhận cảnh báo Zalo. Điện thoại 390px: khối xếp dọc, hàng không cắt (`rules/size-overflow.md`).

## 10. Thành phần dùng lại và chỗ thiếu
Có: `Pane` (`rex/patterns/pane`), `Row`/`rows`, `Badge` (`rex/ui/badge`) cho nhãn lý do, `states`, `link-list`, `Button` (Thử lại), `skeleton`.
**Thiếu → ghi `GAPS.md` và DỪNG trước khi dựng:** `Alert`/`Banner` cấp trang (đã nằm trong GAPS "Thiếu trạng thái/khối"). Cảnh báo nổi bật "0 người / chưa cấu hình" cần nó; không tự dựng bằng className. **[hỏi 2]** Tạo `Alert` trước (PR riêng), hay tạm dùng `EmptyState` trong `Pane` cho hai trường hợp này?

## 11. Tiêu chí hoàn thành (AC)
- Given admin mở trang, When API trả 200, Then thấy tóm tắt + hai khối kênh, mỗi người đúng tên và nhãn lý do; Zalo hiện chat id đã che như API trả.
- Given `configured:false`, Then cảnh báo "chưa được cấu hình trên máy chủ". Given 0 người, Then cảnh báo "chưa có ai nhận". Hai câu khác nhau.
- Given API lỗi 5xx, Then thông báo lỗi + nút "Thử lại"; 401/403 theo trang tương ứng.
- Given tài khoản không phải admin/super_admin, Then không thấy mục menu, vào thẳng bị 403.
- CI xanh: `check-design`, `check-reuse`, `check-ui-drift`, `audit`, `contrast-stage`; ảnh 390/820/1280 sáng + tối đính kèm PR.
- Làm trong `rex/` sau công tắc theo người dùng. Chỉ merge khi elc-go#124 đã lên production; chưa thì nhãn `cho-chuyen-doi` + thêm vào elc-temp#171.

## 12. Wireframe
Chỉ làm sau khi brief được duyệt.

## Câu hỏi cần chủ dự án
1. Có cần đánh dấu "bạn" ở dòng của người đang đăng nhập? (cần thêm cờ ở elc-go hoặc so email ở FE; email thì FE đã biết từ `/me`.) Đề xuất: so email ở FE, không đổi API.
2. `Alert` cấp trang: tạo trước, hay tạm `EmptyState`? Đề xuất: tạo `Alert` (PR nhỏ riêng), vì GAPS đã ghi thiếu và nhiều trang admin sẽ cần.
3. Vị trí: route riêng `/admin/canh-bao` hay khối thứ hai ngay trên trang Tài khoản? Đề xuất: **route riêng dưới `(dashboard)`** vì đây là thông tin cả hệ thống, trang Tài khoản là của từng người. (Route mới trong `app/`: kiểm luật định tuyến, không đụng bảng `urls` vì là admin.)

## Bố cục rút từ nhiệm vụ nào
Tóm tắt trên cùng ← nhiệm vụ 3 (sự cố: có tới ai không). Hai khối kênh ← nhiệm vụ 1. Khối "muốn thêm hoặc bớt" ← nhiệm vụ 2. Không bê bố cục từ trang tham chiếu nào.
