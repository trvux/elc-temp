# Nguyên tắc không thương lượng

## 1. Học cơ chế, không sao chép (chủ dự án yêu cầu 2026-12-07; **cập nhật 2026-12-08 bởi ADR-0012**)
**Cập nhật 2026-12-08:** chủ dự án chốt "làm giống Rex luôn" (ADR-0012). Từ nay **được làm giống Rex về cơ chế và cấu trúc** (khung ô, header, menu, tìm kiếm, hover, chuyển động, trang lỗi, sáng/tối; số đo ở `rules/interaction-motion.md`). **Vẫn cấm chép tài sản và nội dung** của Rex: logo, mascot, ảnh ứng dụng và thiết bị, gradient và hạt phim, font Suisse, câu chữ, hình 404. Bài kiểm tra che logo bên dưới nay chỉ áp cho **tài sản và câu chữ**. Bảng dưới là lịch sử và phần còn hiệu lực ở cột "Cấm chép" về tài sản.

Khi lấy cảm hứng từ một sản phẩm khác (Rex, Vercel, Linear...), được phép học **cơ chế, mô hình, cách tổ chức**. **Cấm** bê nguyên bố cục, hình ảnh, cách xếp, văn bản, hay thành phần đặc trưng của họ.

| Được học (cơ chế) | Cấm chép (bề mặt): **từ ADR-0012 chỉ còn hiệu lực cho tài sản và câu chữ; hàng về "bố cục, cách xếp, cấu trúc trang" không còn cấm** |
|---|---|
| Các khối cùng bo góc, cùng khe, mỗi khối một thông điệp | Chia hero thành ô chữ + ô gradient + ô thiết bị đúng như họ |
| Một công thức xuất hiện cho mọi thứ; bộ easing ít | Cùng cặp "nút đặc + nút xám chìm" kèm hàng biểu tượng bên dưới |
| Bo góc đồng tâm; màu pha từ bốn biến gốc | Ảnh minh họa dựng cửa sổ phần mềm + dock + điện thoại |
| Sản phẩm thật làm nhân vật chính | Dùng đúng hạt phim, gradient, độ bóng của họ làm bản sắc |
| Phân cấp bằng hai tông chữ | Câu chữ, cấu trúc trang, thứ tự phần |

**Bài kiểm tra (đã thu hẹp bởi ADR-0012):** đặt trang ELC cạnh trang gốc, che logo và chữ. Nếu nhìn ra **cùng tài sản hoặc cùng câu chữ** (logo, ảnh, gradient, văn bản) thì là sao chép, làm lại. Nhìn ra cùng **cấu trúc và cơ chế** thì được phép (ADR-0012). Bố cục từng trang của ELC vẫn được **rút từ IA và nhiệm vụ của khách ELC** (xem `ia/`) cho những phần Rex không có tham chiếu (nhóm sản phẩm, chi tiết sản phẩm, form, admin).

Trường hợp đã vi phạm và đã sửa: bản đầu trang vào chép hero của Rex (ô chữ trái + ô gradient chứa cửa sổ phần mềm + ô đen + các ô nửa). Đã thay bằng bố cục rút từ nhiệm vụ của ELC (nhận hồ sơ nằm ngay trong khối đầu). Xem `adr/0006`.

## 2. Một nguồn duy nhất (SOLID áp vào giao diện)
- **S (một trách nhiệm):** `components/ui/` = primitive của shadcn; `components/patterns/` = mẫu dùng chung (Pane, TwoTone, Row, StepList, QuoteTable, SiteHeader...); `components/features/` = khối nghiệp vụ (IntakeForm); `app/` = chỉ **ghép** các khối. Trang không chứa quyết định hình dáng.
- **O (mở để mở rộng, đóng để sửa):** thêm hình dáng mới bằng **biến thể** (`cva`) trong `patterns/`, không sửa chỗ dùng, không thêm className tại trang.
- **L (thay thế được):** mọi biến thể của một component phải dùng được ở mọi chỗ component đó xuất hiện (Pane `default`/`inverse` thay nhau không hỏng bố cục).
- **I (giao diện nhỏ):** component nhận props tối thiểu; không nhận `className` để chỉnh hình dáng (Pane chỉ nhận class bố cục như `md:col-span-2`).
- **D (phụ thuộc vào trừu tượng):** component phụ thuộc **token** (`--radius`, `--paper`, `text-d`...), không phụ thuộc giá trị cụ thể. Đổi ngôn ngữ = sửa `v2/app/globals.css`.
- **DRY:** cùng một kiểu xuất hiện ở hai nơi thì tách thành component. CI (`check-reuse.mjs`) chặn: trang import `Card` trực tiếp; hằng chuỗi class trong trang; `className` hình dáng trên `<Pane>`; chuỗi class dài lặp ≥2 lần.

## 3. Token là luật
Không màu viết thẳng, không giá trị Tailwind tùy ý, không bộ icon ngoài Lucide, không style cứng bằng px. Mọi thứ đi qua `v2/app/globals.css`.

## 4. HTML ngữ nghĩa, kích thước, overflow là bắt buộc
Xem `rules/html-semantic.md` và `rules/size-overflow.md`. CI chặn.

## 5. Không bịa
Không số liệu, thời hạn, cam kết ELC chưa xác nhận (xem `rules/voice.md`). Chỗ chưa có thì ghi đang thiếu.

## 6. Đổi quyết định phải có ADR
Muốn khác `DESIGN.md`, `rules/`, `tokens/`: viết ADR mới trong `adr/`, chờ chủ dự án duyệt.

## 7. Thiếu thứ gì trong design-system: dừng và ngồi lại (chủ dự án yêu cầu 2026-12-07)
Khi một việc cần thứ **không có** ở đây (component, token, trạng thái, luật, loại bố cục, kiểu nội dung): **không tự chế, không làm tạm tại trang.** Ghi vào `GAPS.md`, báo chủ dự án, cùng ngồi quyết, rồi bổ sung vào `patterns/` + `rules/` + ADR nếu là quyết định, và chỉ sau đó mới dùng. Những gì đã biết là còn thiếu nằm sẵn trong `GAPS.md`; những thứ chưa biết sẽ lộ ra khi đụng tới, và đó là lúc dừng.

## 8. Mọi chốt chặn phải được thử hai chiều
Một chốt chặn chưa từng thấy bắt lỗi thì chưa đáng tin. Trước khi tin: chạy trên code đúng (phải sạch) và trên code cố ý sai (phải bắt). Chính các chốt chặn của dự án này từng sai và đã được sửa bằng cách đó (xem ADR 0008, hệ quả).
