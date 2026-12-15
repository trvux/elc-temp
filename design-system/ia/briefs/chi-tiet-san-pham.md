# IA brief: Chi tiết sản phẩm (`/san-pham/[slug]`)
Trạng thái: **bản nháp chờ chủ dự án duyệt** · 2026-12-07 · người viết: Claude. Nhãn: **[đo]** số liệu thật · **[chat]** từ 22 ảnh chat khách · **[đề xuất]** Claude đặt, chưa duyệt · **[hỏi]** cần chủ dự án quyết.
Chưa audit trang hiện tại (HTML thật); brief này viết từ dữ liệu, chưa so với bố cục đang chạy.

## 1. Loại trang, ai vào, từ đâu
- 178 trang chi tiết xuất bản, chưa xóa (Daikin 117, Menred 32, Acis 16, LG 13) trong 16 danh mục; theo nhóm: Máy lạnh 130 (treo tường 59, âm trần 24, giấu trần 21, áp trần 20, tủ đứng 6), Cấp khí tươi thu hồi nhiệt 27, Nhà thông minh 16, Máy lọc nước 5. **[đo lại 2026-12-07 theo điều kiện `status = published` và `deleted_at` rỗng; bản ghi trước ghi 195 vì đếm cả 18 sản phẩm đã xóa mềm]**
- GSC 90 ngày: 261 URL sản phẩm, 5.535 hiển thị, **118 click** (2%). Hạng thường 15–60. **[đo]**
- GA4 90 ngày: **1.799 phiên vào thẳng trang sản phẩm**; điện thoại 68%; kênh: **Paid Search 72%** (Ads đã tạm dừng ~10/10), Direct 13%, Organic 10%, AI Assistant 1,8%. Sự kiện trên trang sản phẩm: 1.494 `view_item`, **13 `click_zalo`, 18 `qualify_lead`** (khoảng 1,7% phiên). **[đo]**
- Hệ quả: lượng khách trang này phần lớn là **khách lẻ do quảng cáo**, nhưng **khách dự án cũng đến đây** để tra thông số/giá thiết bị (xem mục 2). Vì Ads đã dừng, số 72% sẽ giảm; nên thiết kế theo nhiệm vụ, không theo tỉ lệ kênh hiện tại.

## 2. Nhiệm vụ của khách, xếp theo giá trị
1. **Bên mua thiết bị / tư vấn thiết kế cho công trình** (nhóm ưu tiên): có sẵn **mã model** (FCFC71DVM, FDBNQ13MV1, P5-CLS 4.0E, Q6...) hoặc bảng thiết bị; cần **xác nhận đúng model, thông số, và xin báo giá theo số lượng**. **[chat]** Họ hỏi "báo tách máy bao nhiêu, công lắp bao nhiêu", và gửi nguyên bảng mã. 
2. **Chủ nhà/hộ gia đình**: so máy theo HP/BTU/độ ồn/tiết kiệm điện, xem giá, nhắn Zalo. **[đo]** truy vấn GSC: "máy lạnh tủ đứng 5hp daikin", "máy lạnh cassette 5hp", "giá bao nhiêu".
3. **Người tra cứu kỹ thuật** (kiến trúc sư, kỹ sư): kích thước, ống gas, chiều dài ống tối đa, chênh lệch độ cao, nguồn điện. **[đo]** các thuộc tính này có ở 130–136 sản phẩm.
- **Khách tìm theo mã model chiếm 121/308 truy vấn** tới trang sản phẩm (403/1.197 hiển thị): "fdbnq13mv1", "idc09m1", "new5". **[đo]** → mã model phải nổi bật và tra được.

## 3. Câu hỏi phải trả lời ngay (không cuộn) và sau đó
**Ngay:** đây đúng là máy gì (tên + mã model), công suất (HP/BTU hoặc m³/h), có phù hợp không (loại máy, phạm vi làm lạnh hiệu quả), giá nếu có, làm sao liên hệ (Zalo/gửi hồ sơ). **[đề xuất]**
**Sau (cuộn hoặc mở rộng):** bảng thông số đầy đủ, mô tả chi tiết, ảnh khác, thiết bị đi kèm (dàn nóng/dàn lạnh/mặt nạ), dịch vụ lắp đặt đi kèm, sản phẩm tương tự.

## 4. Dữ liệu có sẵn và độ đầy
Từ DB (178 xuất bản, chưa xóa): ảnh 178/178 (trung bình 3,3; nhiều nhất 7) · mô tả 178/178 (624–17.905 ký tự, trung bình 8.242) · `meta_description` 178/178 · giá hiển thị 130/178 (73%) · **điểm nổi bật `highlights` 0/178** · **câu hỏi thường gặp theo sản phẩm 0** · thuộc tính trung bình 17,8/SP (ít nhất 1, nhiều nhất 25). **[đo lại 2026-12-07]**
Thuộc tính phổ biến (số SP có, trên 178): tình trạng 178, trọng lượng 153, công suất làm lạnh 130, phạm vi làm lạnh hiệu quả 130, loại gas 130, kích thước ống đồng 130, kích thước 130, phân khúc HP 130, chiều dài ống gas tối đa 130, chênh lệch độ cao 129, Inverter 129, mã dàn lạnh 117, mã dàn nóng 115, độ ồn 111, CSPF 108, xuất xứ 106, điện năng tiêu thụ 97, loại máy 83, nguồn điện 72, mã mặt nạ 70.
**Thiếu và cần ELC bổ sung nếu muốn dùng:** điểm nổi bật (0), câu hỏi thường gặp theo sản phẩm (0), giá cho 48 sản phẩm còn lại (178 trừ 130 có giá), thông số khí tươi (m³/h, hiệu suất thu hồi nhiệt) chưa kiểm có đủ ở thuộc tính không. **[hỏi]** Mô tả dài (trung bình 8 nghìn ký tự) vi phạm nguyên tắc "ít chữ"; cần quyết gập lại hay chỉ hiện phần đầu (xem mục 5).

## 5. Phân cấp nội dung (khối theo thứ tự ưu tiên) [đề xuất]
Mỗi khối một thông điệp (quy tắc `PRINCIPLES.md`). Bố cục thật chốt ở tầng wireframe.
1. **Đầu trang: nhận diện sản phẩm.** `<h1>` tên + mã model (Geist Mono); thương hiệu, danh mục; ảnh chính (`Media`, khung cố định). Không quảng cáo.
2. **Thông số chính** (4–6 dòng, Geist Mono): công suất, loại máy, phạm vi làm lạnh, loại gas, Inverter, độ ồn. Chọn theo danh mục (máy lạnh khác máy khí tươi).
3. **Hành động:** giá (nếu có) + "Gửi bản vẽ / nhờ báo giá" + "Nhắn Zalo (soạn sẵn tên + mã model)". Với người mua thiết bị: ô "số lượng" tùy chọn trong hồ sơ. **[hỏi]** có niêm yết giá hay không, xem mục 6.
4. **Bảng thông số đầy đủ** (`<table>` có `<caption>`, `<th scope>`; nhóm theo `group_label`), hiện toàn bộ nhưng nằm sau khối 3.
5. **Thiết bị đi kèm:** mã dàn lạnh / dàn nóng / mặt nạ (đã có thuộc tính) kèm liên kết sang sản phẩm đó nếu có trong DB.
6. **Lắp đặt và dịch vụ đi kèm** (tối đa 3 dịch vụ, thi công trước; đã có trên trang hiện tại theo handoff).
7. **Mô tả chi tiết** (`Prose`): mặc định gập, hiện đoạn đầu + "Xem thêm".
8. **Ảnh bổ sung**, **sản phẩm tương tự** (cùng danh mục và công suất).
9. (Khi có dữ liệu) **Câu hỏi thường gặp**.

## 6. Hành động chính và phụ
- **Chính:** gửi hồ sơ/báo giá (vào `/form` hoặc ô nhận hồ sơ, kèm sản phẩm đã chọn) và nhắn Zalo với tin soạn sẵn. Phát sự kiện GA4 hiện có: `view_item`, `click_zalo`, `qualify_lead`, `generate_lead`, `lead_form_step`; **không làm mất** khi làm lại. **[đo]**
- **Phụ:** so sánh (đã có `/so-sanh`?), yêu thích/wishlist (app cũ có nhóm wishlist dialog), chia sẻ.
- **[hỏi] Giá:** DB có giá cho 130/178. Ghi chú sản phẩm cũ: "Không niêm yết giá dịch vụ" (dịch vụ), còn sản phẩm bán lẻ thì có giá hiển thị. Cần chủ dự án xác nhận: giá hiện cho mọi khách, hay chỉ "từ... " với nhóm bán lẻ, và với khách dự án thì chỉ "Nhờ báo giá".

## 7. Trạng thái (dùng `patterns/states.tsx`)
Sản phẩm không tồn tại hoặc lưu trữ (1 sản phẩm `archived`): 404 theo luật routing (URL không có trong bảng: Next trả 404; `gone`: 410). Thiếu ảnh: khung xám có chữ "Chưa có ảnh". Thiếu giá: "Liên hệ báo giá". Thiếu thuộc tính: ẩn dòng (không hiện "—"). Đang tải: `LoadingBlock` cùng kích thước khung ảnh và bảng. Lỗi tải: `ErrorState`.

## 8. SEO và GEO
- Title/description theo **truy vấn thật** (có mã model): mẫu "Máy lạnh Daikin Inverter 1HP FTKB25ZVMV" (đã có `meta_title`, `meta_description` 178/178; giữ).
- Một `<h1>`; `<h2>` cho từng khối; bảng thông số dạng `<table>` để AI trích dẫn chính xác (GEO); JSON-LD `Product` (`name`, `brand`, `mpn`, `image`, `offers` nếu có giá), `BreadcrumbList`.
- **Không đổi URL, redirect hay slug** (luật routing; bảng `urls` là nguồn duy nhất).
- Mô tả dài giữ trong DOM (không ẩn bằng JS) để cào được; chỉ gập bằng CSS/`<details>`.

## 9. Điều hướng
Breadcrumb: Sản phẩm > Danh mục > Sản phẩm. Lên danh mục; ngang: sản phẩm tương tự. Điện thoại: hành động chính cố định ở đáy (thanh dính, dùng `z-header`), không che nội dung; cần mẫu nav điện thoại (xem `GAPS.md`).

## 10. Thành phần dùng lại và thiếu
Có sẵn: `Pane`, `TwoTone`, `Label`, `QuoteTable` (cùng họ với bảng thông số), `Media`, `Prose`, `Link`, `LoadingBlock`/`EmptyState`/`ErrorState`, `SiteHeader/Footer`, `IntakeForm`.
**Thiếu, phải ngồi lại tạo (ghi vào `GAPS.md`) trước khi dựng:** (a) bảng thông số có nhóm (`SpecTable`) và hàng thông số chính (`SpecRow`) bằng Geist Mono; (b) thư viện ảnh sản phẩm (ảnh chính + ảnh nhỏ); (c) thanh hành động dính trên điện thoại; (d) breadcrumb; (e) thẻ sản phẩm tương tự; (f) JSON-LD Product helper.

## 11. Tiêu chí hoàn thành (AC), Given/When/Then
- **AC1** Given sản phẩm xuất bản có đủ dữ liệu, When mở trang ở 320px và 390px, Then thấy trong màn đầu: tên, mã model, công suất, và một hành động liên hệ; không cuộn ngang.
- **AC2** Given sản phẩm không có giá, When mở trang, Then không có số "0" hay "—" ở chỗ giá; hiện "Liên hệ báo giá".
- **AC3** Given 178 sản phẩm, When chạy `audit.mjs`, `audit-ux.mjs`, `audit-env.mjs`, `audit-layout.mjs` (đang ở PR #140, chưa vào main), `contrast-stage.mjs` (trong `v2/scripts/`) trên mẫu đại diện (1 sản phẩm mỗi danh mục, gồm tên dài nhất và ít thuộc tính nhất), Then sạch ở 4 độ rộng, sáng và tối.
- **AC4** Given bảng thông số, Then `<table>` có `<caption>` và `<th scope>`; JSON-LD `Product` hợp lệ.
- **AC5** Given trang cũ và trang mới, When so URL, Then **không URL nào đổi**, ma trận `scripts/routing-compare/matrix.py` không lệch.
- **AC6** Given bấm "Nhắn Zalo", Then phát `click_zalo` kèm mã model; Given gửi hồ sơ, Then `generate_lead`/`qualify_lead` như hiện tại.
- **AC7** Chrome 102 (Chromium giả lập) hiển thị đọc được, không mất chữ phụ (xem `rules/browser-support.md`).

## 12. Bố cục rút từ nhiệm vụ nào (bài kiểm tra che-logo)
Thứ tự khối đi theo nhiệm vụ 1 và 3 (xác nhận đúng model rồi xin báo giá), không theo bố cục của trang tham chiếu nào. Tầng wireframe (Figma, kit shadcn) chỉ làm **sau khi** chủ dự án duyệt brief này.

## Quyết định của chủ dự án (2026-12-07)
1. **Giá:** hiện cho mọi khách. Sản phẩm không có giá (48/178): dòng giá vẫn giữ chỗ, hiện chữ "Liên hệ báo giá" cùng hai nút hành động (gửi hồ sơ, nhắn Zalo). Không hiện "0" hay "—", không ẩn dòng (giữ bố cục ổn định). JSON-LD bỏ `offers` khi không có giá. [đề xuất của Claude, chủ dự án nhờ góc nhìn và chấp nhận]
2. **Mô tả dài:** gập lại, hiện đoạn đầu và "Xem thêm"; toàn bộ vẫn nằm trong HTML (`<details>`).
3. **Điểm nổi bật và câu hỏi thường gặp:** ELC sẽ sớm bổ sung đầy đủ. Dựng khối ngay, ẩn khi sản phẩm chưa có dữ liệu.
4. **Ô số lượng:** chủ dự án chưa chắc (nhiều tệp khách, nhiều biến thể). Quyết tạm: KHÔNG làm ô số lượng riêng; form hồ sơ có một ô ghi chú tự do tùy chọn ("Số lượng, địa chỉ công trình, yêu cầu khác"). Đo GA4/nội dung ghi chú vài tuần rồi quyết lại; đổi sau này không đụng bố cục.

## Ca khó thử bằng dữ liệu thật (2026-12-07, khung 320px)
Đã thử trong Figma (trang "R1 Chi tiết sản phẩm", ba khung "Thử khung hẹp 320") bằng sản phẩm thật từ DB (chỉ đọc):
- **A. Tên dài nhất (69 ký tự), chưa có giá, 3 thuộc tính:** "Máy lọc không khí và cấp khí tươi, khử nồm, thu hồi nhiệt Q6 (Menred)".
- **B. Nhiều thuộc tính nhất (25), giá lớn 26.191.296đ, giá trị dài, mã dài:** "Máy lạnh âm trần cassette Daikin 2HP FCNQ18MV1" (có giá trị như "Không inverter (không tiết kiệm điện) - loại 1 chiều (chỉ làm lạnh)", "Từ 20 đến 30 m2 (Từ 60 đến 90 m3)", mã ghép "FCNQ18MV1 / RNQ18MV1 + BRC1E63 + BYCP125K-W18").
- **C. Ít thuộc tính nhất (1), chưa có giá:** "Ống cấp gió tươi chuyên dụng HDPE 2 lớp (Menred)".

**Lỗi bắt được và quy tắc rút ra (bắt buộc khi dựng `SpecTable`/`SpecRow`):**
1. **Hàng thông số không được để nhãn và giá trị tranh một dòng.** Bản đầu (giá trị co theo nội dung) làm nhãn bị bóp còn một chữ mỗi dòng và giá trị tràn khung. Quy tắc: cột nhãn chiếm 2 phần, cột giá trị chiếm 3 phần (tỉ lệ 2:3 cố định, không theo nội dung), CẢ HAI xuống dòng được, giá trị căn phải, mã dài `overflow-wrap: anywhere`; hàng cao theo nội dung (không chiều cao cố định).
2. **Nhãn nhóm** ("Dàn lạnh", "Dàn nóng"...) cần khoảng cách trên 24px và dưới 4px (theo lưới 4pt), không dính hàng đầu.
3. **Tiêu đề `<h1>` sản phẩm: 24px trên điện thoại, 40px trên máy tính** (không dùng 40 và 56). Ở 40px tên 69 ký tự chiếm 5 dòng và đẩy nút hành động xuống dưới màn hình 320x568. Với 24px nút "Gửi bản vẽ" nằm ở khoảng y 540 đến 560; thêm thanh hành động dính ở đáy để AC1 (luôn có một hành động liên hệ trong màn đầu) đúng với mọi độ dài tên. **AC1 áp dụng ở cả 320px và 390px.**
4. **Chưa có giá** hiện chữ "Liên hệ báo giá" ngay dòng giá, chữ Geist 16px (không dùng Geist Mono), không làm lệch bố cục. Có giá thì Geist Mono 24px; số 8 chữ số vẫn vừa 320px.
5. **Ít thuộc tính** (1 dòng): khối "Thông số chính" và "Bảng thông số đầy đủ" vẫn hiện được, không để khoảng trống lớn; khối nào không có dữ liệu thì ẩn (không hiện "—").
Cách kiểm tự động khi dựng thật: thêm ba sản phẩm này vào mẫu đại diện của AC3, chạy các chốt chặn trong `v2/scripts/` (`audit.mjs`, `audit-ux.mjs`, `audit-env.mjs`, `audit-layout.mjs` đang ở PR #140, `contrast-stage.mjs`) ở 320, 390, 820, 1440.

## IA theo mức ưu tiên (chủ dự án duyệt 2026-12-12, áp cho giao diện mới)
Thay thứ tự khối ở mục 5 nếu khác nhau.

| Mức | Nội dung | Trình bày |
|---|---|---|
| 1. Thấy ngay | ảnh, tên, mã model, công suất và diện tích phòng, giá ("thiết bị + VAT"), chọn công suất, Zalo, gửi bản vẽ | chữ to; điện thoại có hai nút dính đáy |
| 2. Trước khi nhắn | công lắp chưa gồm, giao hàng, bảo hành, đổi trả, dịch vụ lắp | mỗi ý một dòng ngắn |
| 3. Kiểm chứng | bảng thông số, thiết bị đi kèm, đánh giá, công trình đã làm (chưa có dữ liệu nối) | bảng |
| 4. Đọc thêm | mô tả, câu hỏi, máy tương tự, chia sẻ, đã xem | gập lại |

Chính sách (chủ dự án, 2026-12-12): giá niêm yết chỉ gồm thiết bị và VAT; bảo hành và đổi trả theo điều kiện của từng hãng (ELC tiếp nhận, hãng quyết); giao hàng miễn phí khu gần ELC trong TP.HCM, nơi xa tính phí theo khu vực.
