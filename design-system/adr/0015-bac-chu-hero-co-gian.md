# ADR-0015: bậc chữ hero co giãn theo màn hình (theo Rex), dòng cách 1,15, font Inter
- **Trạng thái:** Accepted. Duyệt: chủ dự án, 2026-12-12, trong phiên làm việc ("giống rex bổ sung design system"; "giữ vì tiếng việt"; "okay theo letter spacing").
- **Bổ sung:** thang chữ 12/14/16/24/40/56 (DESIGN.md mục 5). **Ngoại lệ có giới hạn của ADR-0010** (dòng cách ≥ 1,25 ở bậc lớn): riêng `text-hero` dùng 1,15.

## Bối cảnh
Đo pane chữ của hero Rex ở 8 độ rộng (320 tới 1728; số đo ở `04-co-che/hero-pane-chu-do-responsive.md`): chữ tiêu đề không nằm trên thang cố định mà co theo màn hình, và nút, icon, mark co theo cùng tỉ lệ. Rex dùng Suisse Intl (trả phí) với dòng cách 1,06 cho tiếng Anh.

## Quyết định
1. Thêm bậc `text-hero`: dưới `lg` (64rem) bằng 8,88vw, chặn 28px tới 53px; từ `lg` cố định 34px, tới ~1480px thì 2,29vw, chặn 44px. Chỉ dùng cho tiêu đề hero.
2. Letter-spacing −3,5% cỡ chữ (đúng Rex). Dòng cách 1,15 (không theo 1,06 của Rex vì dấu tiếng Việt chạm nhau). Đã thử Inter 34px ở 1,0 / 1,06 / 1,10 / 1,15 / 1,25 (2026-12-12): với câu xấu nhất (chữ hoa nhiều dấu ngay dưới dòng có dấu nặng), 1,06 trở xuống thì dấu chạm nhau, 1,10 còn sát, từ 1,15 tách rõ. 1,25 (ADR-0010) vẫn áp cho các bậc chữ lớn khác.
3. Font giữ Inter (không có Suisse). Chỉ bắt chước tỉ lệ và letter-spacing.
4. Nút, mark, icon trong pane hero tính theo cỡ chữ hero bằng đơn vị `em` (nút cao 2em, chữ nút ≈ 0,64 cỡ hero; mark ≈ vw/6, chặn 100px dưới lg, 64px từ lg), nằm ở lớp `.hero-pitch` trong `shared/styles/rex.css`, dùng qua pattern `HeroPitch`. Trang không tự viết số.

## Hệ quả
Một bậc chữ mới, một pattern mới. Đổi số đo thì sửa ở token, không sửa ở trang.
