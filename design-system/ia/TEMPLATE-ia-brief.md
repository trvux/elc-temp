# Mẫu IA brief (một bản cho MỖI LOẠI TRANG, làm trước khi thiết kế giao diện)
Đặt tên `ia/briefs/<loai-trang>.md`. Không có brief được duyệt thì không được dựng bố cục loại trang đó.

1. **Loại trang và route** (từ `page-types.md`); ai vào, vào từ đâu (Google, AI chat, Zalo, trực tiếp; có số liệu GA4/GSC).
2. **Nhiệm vụ của khách, xếp theo giá trị**, kèm bằng chứng (truy vấn thật, đoạn chat thật, hành vi GA4, bảng DB). Phân biệt nhóm ưu tiên (người có dự án) và nhóm phụ (hộ gia đình).
3. **Câu hỏi khách phải được trả lời ngay** (không cuộn) và câu hỏi trả lời sau.
4. **Dữ liệu có sẵn**: trường DB, độ đầy của dữ liệu (có bao nhiêu bản ghi thiếu trường?), dữ liệu thiếu cần ELC bổ sung. Không bịa.
5. **Phân cấp nội dung**: danh sách khối theo thứ tự ưu tiên, mỗi khối một thông điệp, nguồn dữ liệu của khối, khối nào bắt buộc/tùy chọn.
6. **Hành động chính và phụ** (gửi hồ sơ, nhắn Zalo, tải tài liệu...) và đường đi tới `/form`; sự kiện GA4 phải phát.
7. **Trạng thái**: đang tải, rỗng, lỗi, thiếu dữ liệu từng khối (dùng `states`).
8. **SEO và GEO**: title/description theo truy vấn thật, cấu trúc heading, JSON-LD, nội dung AI trích dẫn được; không đổi URL (bảng `urls`).
9. **Điều hướng**: lên/xuống/ngang (breadcrumb, liên quan), trên điện thoại.
10. **Thành phần dùng lại**: patterns nào đã có; **thiếu gì thì ghi vào `GAPS.md` và dừng** để ngồi lại.
11. **Tiêu chí hoàn thành (AC)**: dạng Given/When/Then, cộng các chốt chặn CI phải xanh.
12. **Wireframe** (Figma) chỉ làm SAU khi brief được duyệt.
Mỗi brief kết thúc bằng "Bố cục rút từ nhiệm vụ nào" để reviewer áp bài kiểm tra che-logo (`PRINCIPLES.md` mục 1).
