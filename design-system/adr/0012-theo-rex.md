# ADR-0012: Làm giống Rex về cơ chế và cấu trúc (thay một phần ADR-0006)
- **Trạng thái:** Accepted (chủ dự án, 2026-12-08: "tao muốn làm giống rex luôn")
- **Ngày:** 2026-12-08 · **Người quyết:** chủ dự án · **Soạn:** Claude · Issue: #146
- **Thay:** một phần ADR-0006 (mục "cấm chép bố cục, cách xếp, thành phần đặc trưng"). Phần cấm chép tài sản và nội dung của Rex vẫn giữ.

## Bối cảnh
ADR-0006 (2026-12-07) cấm bê bố cục của Rex sau khi bản thử đầu chép nguyên hero. Từ đó đã đo kỹ Rex và Superlogical: 8 trang, 7 cỡ màn (360 đến 1920), sáng và tối, dùng chuột và bàn phím thật, đo chuyển động từng khung hình (`research/rex-mechanisms.md`, các mục "Đo lần 2" đến "Đo lần 6"). Chủ dự án xem kết quả và chốt: muốn ELC làm giống Rex, không chỉ học vài cơ chế rời. Cái họ làm "rất art" nằm ở chỗ **mọi thứ cùng một bộ hằng số và một cách hành xử**, nên học từng mảnh sẽ mất cái đó.

## Quyết định
**Được làm giống Rex, và nên làm nguyên bộ**, ở các lớp sau. Số đo cụ thể nằm ở `rules/interaction-motion.md` (nguồn duy nhất cho hằng số chuyển động và luật tương tác).

| Lớp | Làm giống Rex |
|---|---|
| Khung trang | Lưới **ô (pane)**: cùng bo (`--radius` 14px), khe đều, mỗi ô một thông điệp, ô đổi bố cục theo bề rộng **của chính nó** (`container-type`), một cột từ dưới 48rem (Rex: một cột ≤ 768px; mốc **chính** đổi header và lưới là 56rem; ELC dùng cả hai: 48rem cho cột ô, 56rem = `md` cho header) |
| Header | Thanh **tràn ngang**, kính mờ, không bo; trên trang có hero thì **ẩn ở màn đầu rồi trượt xuống** khi cuộn qua hero; trang nội dung luôn hiện |
| Menu điện thoại | **Lớp phủ toàn màn hình** trượt từ phải, một nút ☰ biến thành X tại chỗ, cùng đường cong và thời lượng với lớp menu |
| Tìm kiếm | Nút tìm **bung ra thành hộp** (View Transition), `dialog` modal + combobox ARIA, kết quả nhóm theo trang, Esc trả focus |
| Tương tác | Hover chỉ làm **một việc**, 0,1 / 0,15s, bọc trong `(hover: hover)`; vạch chọn trượt; accordion điều khiển một minh hoạ |
| Chuyển động | Một bộ thời lượng và đường cong dùng chung (0,1 / 0,15 / 0,28 / 0,32 / 0,6s) |
| Trang lỗi | Trang 404 riêng, trả đúng 404 + `noindex`, một câu, có nghệ thuật chuyển động |
| Sáng/tối | Chỉ khác **màu và tệp ảnh**; hình học và chuyển động dùng chung; `theme-color`, favicon, màu vùng chọn theo chế độ |
| Giọng trang | Trang pháp lý khác giọng trang tiếp thị (đơn sắc, một cột hẹp) |

**Vẫn cấm chép (tài sản và nội dung của Rex, không phải cơ chế):**
- Logo, mascot, icon ứng dụng, ảnh chụp ứng dụng và thiết bị, hình nền gradient và hạt phim của họ, bảng màu cam/tím làm bản sắc, font Suisse Intl, văn bản và khẩu hiệu ("Meet X."), sơ đồ, và hình 404 của họ (ba ký tự rơi).
- ELC dùng **tài sản và nội dung của ELC**: bản vẽ, ống gió tự vẽ, ảnh công trình thật, chữ của ELC, Geist.
- Bài kiểm tra che logo của `PRINCIPLES.md` mục 1 được **thu hẹp**: chỉ áp cho **tài sản và câu chữ**, không áp cho cấu trúc và cơ chế.

**Chỗ ELC cố ý KHÁC Rex (Rex làm chưa tốt hoặc ELC có nhu cầu khác; 9 chỗ):**
1. **Menu điện thoại bẫy focus** và đặt phần còn lại của trang `inert` khi mở (Rex để focus vẫn ở nút và Tab ra được phía sau menu).
2. **Trang 404 có đường đi tiếp**: liên kết về trang chủ, ô tìm mã model, 3 đường vào chính; phần nghệ thuật `aria-hidden` nhưng có chữ (Rex không có liên kết nào).
3. **Vòng focus riêng cho mọi trang** (Rex chỉ có ở docs; trang tiếp thị dùng mặc định trình duyệt).
4. **Số đo theo lưới 4pt của ELC**: lề và khe 8px (Rex 6px), thang chữ 12/14/16/24/40/56 (Rex dùng thang chảy). Cơ chế giống, số khác vì hệ ELC đã có thang riêng.
5. **Nút hành động chính của ELC** (gửi bản vẽ) luôn có đường tới trong tầm tay: hero có nút ở trong; trang nội dung có nút trong header và thanh dính điện thoại.
6. Menu lớn **chỉ ở Sản phẩm**; các mục khác là liên kết thẳng (đã chốt "Gọn").
7. Tìm kiếm theo **mã model** (Rex tìm theo tài liệu).
8. **Header trang nội dung luôn có kính và đường chân** (Rex ở changelog/docs để trong, chỉ mờ khi cuộn), vì trang ELC dày nội dung và phải tách header khỏi nội dung. Cao 56px (Rex 54).
9. Nhóm tài nguyên ELC có thêm: bảng thông số, bộ lọc, hồ sơ báo giá; Rex không có, nên phần này **không** có tham chiếu từ Rex (xem nhóm sản phẩm).

## Lý do và phương án đã loại
- **Giữ ADR-0006 nguyên văn, học từng cơ chế rời:** đã làm ở bản đầu; kết quả là header kính mờ không thấy viền, sheet vuông góc, menu không có "chất". Cái thiếu là cách các mảnh ăn khớp (một đường cong dùng cho cả lớp trượt và nút), không phải từng mảnh.
- **Chép cả tài sản:** loại. Đó là tài sản và thương hiệu của người khác, và ELC cần hình riêng (bản vẽ, ống gió) để khách nhận ra mình.
- **Làm khác hẳn Rex:** loại theo quyết định của chủ dự án.

## Hệ quả
- `PRINCIPLES.md` mục 1 và `adr/0006` ghi "thay một phần bởi 0012"; `DESIGN.md` mục 1, mục 4 dòng 11 và mục 6 cập nhật (dòng 12, breakpoint, giữ nguyên); `ia/khung-site.md` cập nhật câu trả lời đã chốt.
- Mọi PR giao diện phải nêu: dùng hằng số nào ở `rules/interaction-motion.md`, và có chỗ nào **lệch** Rex (kèm lý do) hay không.
- Cần thêm chốt chặn CI để các hằng số và hành vi này không trôi (danh sách ở `rules/interaction-motion.md` mục 11; mỗi cái là một lát riêng, kiểm hai chiều theo `PRINCIPLES.md` mục 8).
- Rủi ro: ELC giống Rex về bề ngoài hơn trước; giảm bằng việc giữ **toàn bộ tài sản và nội dung của ELC**, và bằng bài kiểm tra đã thu hẹp ở trên. Chủ dự án chịu trách nhiệm quyết định này.
- Đảo ngược được: các hằng số nằm ở token; đổi một dòng trong `globals.css` đổi cả hệ.
