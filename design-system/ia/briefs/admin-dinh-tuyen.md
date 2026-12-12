# IA brief: admin "Định tuyến"
Trạng thái: **đã duyệt 2026-12-12 (chủ dự án: "e2e pass thì merge", nhận đề xuất)** · 2026-12-12 · issue elc-temp#237 (thuộc #171) · **Rủi ro Lớn** (vùng định tuyến). Chỉ đổi **giao diện** trang xem; không đổi route, bảng `urls`, `proxy.ts`, redirect (luật định tuyến trong CLAUDE.md).

## 1. Loại trang
Admin, trang **chỉ xem** (chẩn đoán). Route giữ `/admin/routing`; chỉ admin, super_admin (`canSeeRouting`).
## 2. Nhiệm vụ
1. "Đường dẫn này bị xử lý thế nào, vì sao?" (kiểm một URL). 2. "Bảng định tuyến đang chạy là bản nào, nạp lúc nào, chế độ nào?" 3. "Có bất thường không?" (số 308/410/404 dò quét, dòng không bao giờ được dùng).
## 3. Trả lời ngay
Chế độ (enforce hay chỉ ghi log), phiên bản bảng, và ô kiểm đường dẫn.
## 4. Dữ liệu
Đọc từ bộ nhớ router của tiến trình (`routingOverview`, `routingStats`, `explain`); số đếm về 0 khi khởi động lại. Không có API mới, không ghi gì.
## 5. Phân cấp (giữ thứ tự hiện có)
1. Ô "Kiểm một đường dẫn" + kết quả (quyết định, dòng khớp, phiên bản, lý do). 2. "Bảng đang chạy" (chế độ, phiên bản, nạp lúc, số live/redirect/gone, lần từ chối gần nhất). 3. "Số đếm" từ lúc khởi động. 4. "Dòng không bao giờ được dùng". Mỗi khối là một `Pane`; dữ liệu giữ nguyên, chỉ đổi vỏ và bố cục theo token Rex.
## 6. Hành động
Chỉ một: gửi ô kiểm (GET, `?kiem=`). Không nút ghi.
## 7. Trạng thái
Chưa có bảng (router chưa nạp): nói rõ "chưa có", không báo lỗi; kiểm rỗng; kiểm có kết quả; danh sách dài cắt ở 50 dòng kèm "và N dòng nữa".
## 10. Thành phần
Có: `Pane`, `Field`/`Input`, `Button`, `Badge`, `rows`. Thiếu: không.
## 11. AC
- Mọi số liệu và kết quả kiểm **giống hệt** trang cũ với cùng đầu vào (test so sánh dữ liệu giữa hai bản).
- Không thêm danh sách URL hay logic định tuyến mới; không import module routing ngoài những gì trang cũ đã dùng.
- Công tắc tắt: trang cũ nguyên. Ảnh 390/820/1280 sáng+tối, `code` dài không tràn.
## Câu hỏi
1. Có muốn đổi **nhãn** kỹ thuật (live, redirect, gone, enforce) sang tiếng Việt, hay giữ nguyên vì là thuật ngữ người quản trị gặp ở log và ADR? Đề xuất: giữ nguyên, thêm giải thích ngắn bên cạnh.
## Bố cục rút từ nhiệm vụ nào
Ô kiểm đứng đầu ← nhiệm vụ 1; bảng đang chạy ← nhiệm vụ 2; số đếm và dòng không dùng ← nhiệm vụ 3.
