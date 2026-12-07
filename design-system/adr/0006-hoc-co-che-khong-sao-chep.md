# ADR-0006: Học cơ chế, không sao chép
- **Trạng thái:** Accepted (chủ dự án, 2026-12-07). **Thay một phần bởi ADR-0012 (2026-12-08):** được làm giống Rex về cơ chế và cấu trúc; phần cấm chép tài sản và nội dung của Rex vẫn giữ.
## Bối cảnh
Khi học từ Rex, bản thử đã bê nguyên bố cục hero (ô chữ trái + ô gradient chứa cửa sổ phần mềm + ô đen + ô nửa), cặp nút đặc/xám, hàng nhãn dưới nút. Chủ dự án chỉ ra: học cơ chế, mô hình, cách tổ chức, không clone.
## Quyết định
*(ADR-0012: bảng "cấm chép bố cục/cách xếp/thành phần" và bài kiểm tra che logo trong mục này **không còn hiệu lực** cho cấu trúc và cơ chế; còn hiệu lực cho tài sản và câu chữ. Bản thay thế hero ở đoạn dưới là lịch sử, không phải yêu cầu hiện hành.)*
Xem `PRINCIPLES.md` mục 1 (bảng được học / cấm chép + bài kiểm tra che logo). Bố cục ELC rút từ IA và nhiệm vụ khách (`ia/`). Bản thay thế: khối đầu = tiêu đề + ô nhận hồ sơ cạnh nhau, rồi "từ bản vẽ đến báo giá", rồi quy trình (khối đảo màu), cuối là công trình và đường phụ cho gia đình. Bỏ gradient stage và hạt phim trang trí.
## Hệ quả
*(Từ ADR-0012: bước "bố cục rút từ nhiệm vụ nào" chỉ còn bắt buộc cho phần Rex không có tham chiếu; bài kiểm tra che logo chỉ áp cho tài sản và câu chữ.)* Mọi PR có phần bố cục phải nêu bố cục được rút từ nhiệm vụ nào; reviewer áp bài kiểm tra che logo.
