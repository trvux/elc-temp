# IA brief: nhóm sản phẩm (hub, nhóm, danh mục, thương hiệu)
Trạng thái: **hồ sơ trang nháp, chờ ngồi bàn với chủ dự án** · 2026-12-07 · người viết: Claude. Nhãn: **[đo]** số liệu thật (DB chỉ đọc) · **[app cũ]** lấy từ mã app hiện tại · **[đề xuất]** Claude đặt, chưa duyệt · **[hỏi]** cần chủ dự án quyết. Chưa đo GA4/GSC riêng cho nhóm này: đo ở buổi bàn nếu cần.

## 1. Loại trang, ai vào, từ đâu
App cũ phục vụ **bốn loại trang trong cùng một đường dẫn `/san-pham/[slug]`** **[app cũ]**: slug được tra trong bảng URL rồi ra một trong: **sản phẩm** (đã làm), **nhóm** (4), **danh mục** (16), **thương hiệu** (12). Cộng trang **hub `/san-pham`** (lưới các nhóm). Nhóm, danh mục và thương hiệu cùng một khuôn **danh sách** có lọc; hub là trang điều hướng.
- Tài liệu cũ (`page-types.md`) ghi "danh sách" là 5 route cùng khung: **chưa đúng**; `/dich-vu`, `/du-an`, `/tin-tuc` sẽ xem riêng.
- Khách vào từ Google (tên nhóm, danh mục: "máy lạnh âm trần", "máy lạnh treo tường") và từ menu. Đây là bước giữa: từ ý định chung tới đúng một mã model.

## 2. Nhiệm vụ của khách, xếp theo giá trị
1. **Bên mua thiết bị/tư vấn công trình (nhóm ưu tiên):** tìm đúng loại (âm trần, giấu trần, tủ đứng), đúng công suất (HP/BTU) và thương hiệu để so rồi chuyển sang trang sản phẩm hoặc gửi bản vẽ.
2. **Chủ nhà/hộ gia đình:** so máy treo tường theo công suất, giá, thương hiệu.
3. **Khách tìm theo mã model** (121/308 truy vấn GSC tới trang sản phẩm là mã model) **[đo, từ brief sản phẩm]**: cần tìm nhanh.

## 3. Dữ liệu có sẵn **[đo]**
- **4 nhóm** (số sản phẩm): Máy lạnh 130 · Cấp khí tươi thu hồi nhiệt 27 · Nhà thông minh 16 · Máy lọc nước 5.
- **16 danh mục có sản phẩm** (số sản phẩm): Máy lạnh treo tường 59 · âm trần đa hướng thổi 24 · giấu trần nối ống gió 21 · áp trần 20 · Máy cấp khí tươi thu hồi nhiệt 18 · Bảng điều khiển 7 · Máy lạnh tủ đứng 6 · Công tắc thông minh 5 · Phụ kiện đồng bộ cấp gió tươi 4 · khử ẩm 3 · Máy lọc nước RO 3 · Cảm biến thông minh 2 · cấp khí tươi một chiều 2 · Remote cầm tay 2 · RO 3 in 1 1 · Máy lọc nước UF 1.
- **Thương hiệu có sản phẩm:** Daikin 117 · Menred 32 · Acis 16 · LG 13; **8 thương hiệu chưa có sản phẩm** (Panasonic, Midea, Hagisu, Mitsubishi, Gree, Samsung, Toshiba, Carrier).
- **178 sản phẩm** xuất bản (chưa xóa; đã đo lại 2026-12-07, bản ghi trước ghi 195 vì đếm cả 18 sản phẩm đã xóa mềm); giá có cho 130/178 (73%). Cộng theo danh mục và theo thương hiệu đều ra 178.
- Danh mục lớn nhất (59) cần phân trang hoặc "xem thêm"; danh mục nhỏ (1 đến 3) lại rất trống.

## 4. Lọc, sắp xếp, tìm **[app cũ]**
Tham số hiện có: `search`, `min_price`, `max_price`, `sort_by`, `brand_ids`, và thuộc tính `attr_*` (ví dụ công suất, loại máy). Trang có tham số lọc được **canonical về URL sạch và noindex** (theo hướng dẫn "faceted navigation" của Google, quyết định đã khóa). **Luật routing: giữ nguyên hành vi này, không đổi URL.**

## 5. Phân cấp nội dung (đề xuất, chờ bàn)
**Trang danh sách (nhóm, danh mục, thương hiệu):**
1. Đầu trang: breadcrumb, `<h1>` tên (ví dụ "Máy lạnh âm trần"), một câu giới thiệu, số sản phẩm.
2. Thanh lọc và sắp xếp (máy tính: cột bên trái hoặc thanh trên; điện thoại: nút "Lọc" mở sheet).
3. Lưới thẻ sản phẩm (ảnh, tên, mã model, công suất, giá hoặc "Liên hệ báo giá").
4. Phân trang hoặc "Xem thêm".
5. Mô tả dài của nhóm/danh mục (SEO, gập được) **[app cũ có `ProductDescription`]**.
6. Dải "Có bản vẽ? Gửi để nhận báo giá" (hành động chính cho khách công trình).
**Hub `/san-pham`:** 4 nhóm dạng ô lớn (ảnh + tên + số sản phẩm), dưới là các danh mục nổi bật theo nhóm.

## 6. Câu hỏi cần chủ dự án
1. **Hub:** hiện 4 nhóm bằng ô lớn, hay dẫn thẳng vào "Máy lạnh" (nhóm chính, 130/178 sản phẩm)? Đề xuất: ô lớn nhưng "Máy lạnh" nổi nhất.
2. **Bộ lọc nào là bắt buộc?** Đề xuất theo hành vi khách: **Thương hiệu**, **Công suất (HP)**, **Loại máy** (inverter hay không, một chiều hay hai chiều), **Khoảng giá**. Có thuộc tính nào khác khách hỏi nhiều không (diện tích phòng, độ ồn)?
3. **Thẻ sản phẩm hiện gì?** Đề xuất: ảnh, tên, mã model (mono), công suất, giá hoặc "Liên hệ báo giá", thương hiệu. Có cần nút "So sánh" (app cũ có `/so-sanh`?) hay "Nhắn Zalo" ngay trên thẻ?
4. **Phân trang kiểu nào?** Danh mục lớn nhất 59 sản phẩm: trang số (tốt cho SEO) hay "Xem thêm" (nhanh trên điện thoại)? Đề xuất: **trang số** (mỗi trang 24 sản phẩm), vì URL từng trang được Google đọc.
5. **Dải "Gửi bản vẽ"** đặt ở đâu trong danh sách (đầu, giữa, cuối), và có hiện ở mọi danh mục không?
6. **Danh mục rỗng/ít sản phẩm** (1 đến 3): vẫn có trang riêng hay gộp vào nhóm? (Quyết định ảnh hưởng URL: theo luật routing đổi URL phải có migration và redirect.)
7. **Mô tả SEO dài:** giữ phần mô tả dài của nhóm/danh mục (gập lại ở cuối trang) như app cũ?

## 7. Trạng thái (dùng `patterns/states.tsx`)
Rỗng sau khi lọc: `NoResults` + nút "Xóa bộ lọc". Đang lọc: `LoadingBlock` cùng kích thước lưới (không nhảy). Lỗi tải: `ErrorState` có thử lại. Danh mục không có sản phẩm: "Chưa có sản phẩm trong mục này" kèm liên kết nhóm cha.

## 8. SEO và GEO
`<h1>` duy nhất; JSON-LD `CollectionPage`/`ItemList` và `BreadcrumbList`; mô tả giữ trong DOM; trang có tham số lọc: canonical + noindex (giữ nguyên); `rel=prev/next` hoặc canonical phân trang theo hướng dẫn hiện hành. **Không đổi URL, redirect hay slug** (luật routing, bảng `urls` là nguồn duy nhất).

## 9. Khối cần có (đối chiếu từ vựng khối)
Có sẵn (đã có trong v2; `Breadcrumb` và `ProductCard` đang ở PR #143, chưa vào `main`): `Breadcrumb`, `ProductCard`, `Pane`, `TwoTone`, `Split`, `NoResults`/`LoadingBlock`/`ErrorState`, `Prose`. **Thiếu, phải ngồi lại tạo trước khi dựng:** (a) lưới thẻ (`CardGrid`: số cột theo màn hình, khe, trạng thái tải); (b) thanh lọc (`FilterBar`: chọn nhiều, khoảng giá, hiện số đã chọn) và sheet lọc trên điện thoại; (c) sắp xếp (`SortSelect`); (d) phân trang (`Pagination`: trang số, đủ cho bàn phím và máy đọc màn hình); (e) ô giới thiệu nhóm cho hub (`TileLink`); (f) dải kêu gọi hành động (`CtaBand`).

## 10. Tiêu chí hoàn thành (AC), Given/When/Then (nháp)
- **AC1** Given danh mục 59 sản phẩm, When mở ở 320px và 390px, Then thấy `<h1>`, số sản phẩm và nút "Lọc" trong màn đầu; không cuộn ngang.
- **AC2** Given bộ lọc chọn Daikin + 2HP, When bấm áp dụng, Then URL có tham số lọc, trang canonical về URL sạch và noindex; kết quả đúng.
- **AC3** Given lọc không ra kết quả, Then hiện `NoResults` với nút "Xóa bộ lọc".
- **AC4** Given 178 sản phẩm, When chạy `audit`, `audit-ux`, `audit-env`, `audit-layout`, `contrast-stage` trên mẫu (danh mục lớn nhất, nhỏ nhất, một thương hiệu, hub) ở 320/390/820/1440, Then sạch.
- **AC5** Given trang cũ và mới, When so URL, Then **không URL nào đổi** (ma trận `scripts/routing-compare/matrix.py`).
- **AC6** Given bấm một thẻ, Then sang trang sản phẩm; GA4 phát `select_item`/`view_item_list` như hiện tại.

## 11. Cách làm lát cắt này
Theo quy trình đã chốt: IA khung (xong bản nháp, chờ chốt) → **buổi bàn IA trang này** → chọn component shadcn theo use case (Select/Combobox cho lọc, Sheet cho lọc điện thoại, Pagination, ...) → làm pattern (mục 9) → thử ca khó (danh mục 59, danh mục 1, thương hiệu không có sản phẩm) → dựng trên localhost → nối dữ liệu → kiểm CI → review → merge.
