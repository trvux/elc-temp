# ADR-0015: Làm lại UI tại chỗ, bỏ `v2/`, shadcn cài mới rồi áp Rex
- **Trạng thái:** Proposed (chờ chủ dự án duyệt). Duyệt miệng phần "bỏ v2, xoá UI cũ" 2026-12-08; các số token ở mục 4 chưa duyệt.
- **Thay:** ADR-0007 (app mới `v2/`, đổi một lần). Giữ ADR-0012 (theo Rex) và ADR-0014 (ui sửa thẳng, patterns chỉ để ghép).
- **Issue:** #168. Tag quay lại: `pre-ui-reset` (= bed67d3c).

## Bối cảnh
Chưa có traffic, nên không cần giữ app cũ chạy trong lúc dựng app mới. Chạy `v2/` song song làm hai bộ token, hai `components.json`, hai CI, và phải chuyển mã sang gốc về sau. Chủ dự án muốn xoá UI cũ, cài lại shadcn, rồi áp Rex/Superlogical.

## Quyết định
1. **Không có `v2/`.** UI cũ và `v2/` đã xoá khỏi app gốc (PR #169). Trang chưa dựng lại hiện khung "Đang dựng lại" (`shared/components/rebuilding.tsx`); xoá dần khi trang có bản mới.
2. **shadcn cài mới:** `base-vega`, màu gốc `neutral`, icon Lucide, `add --all`, `apply vega`. Đường dẫn giữ `@/shared/components/{ui,patterns,features}`.
3. **Áp Rex lên `app/globals.css`** (nguồn token duy nhất) và lên `ui/` (ADR-0014). Không giữ token cũ.
4. **Token đề xuất (cần duyệt):**
   - Nền trang `paper`: `#f5f5f4` sáng, `#10120f` tối (thay `#F2F2F2` / `#1C1E1B` của ADR-0012). Chữ `ink`: `#181d16` / `#ececea`.
   - Pane bo 14px, khe 6px, không viền, không bóng; pane tối `#191b18`.
   - Padding pane admin 24px (Rex landing dùng 64px, quá rộng cho bảng và biểu mẫu).
   - Nhấn cam `#ff8b5d` chỉ cho con trỏ và `<mark>`; trạng thái dùng Badge, không tô màu ô KPI.
5. **Sáng/tối:** `next-themes`, mặc định `light`, có `system`, nút chọn Sáng/Tối/Hệ thống ở chân sidebar admin và menu public. (Trước đây `enableSystem` làm máy ở chế độ tối thấy admin tối.)
6. **Thứ tự dựng:** admin trước (khung `sidebar-07`, Tổng quan), rồi public. Mỗi trang một PR nhỏ theo `09-quy-trinh-lam-fe.md`. Pattern thiếu (`AdminShell`, `TileLink`, `CtaBand`, `CardGrid`, `FilterBar`, `Pagination`) ghi `GAPS.md`, dừng, hỏi chủ dự án.
7. **Giữ nguyên:** `shared/proxy.ts`, `shared/lib` (routing, auth, go-api), phần dữ liệu và action của `modules/`, `app/api`, sitemap/robots/llms/agent-md, GA4, test routing. Không đổi URL.

## Lý do
Một bộ token, một `components.json`, một CI. Mất UI tạm thời không ảnh hưởng ai vì chưa có traffic.

## Hệ quả
- Trong lúc dựng, các trang public mất header/footer, banner cookie (GA4 mặc định từ chối), JSON-LD breadcrumb và vài schema nằm trong component cũ. Mỗi trang dựng lại phải trả lại phần SEO này (AC của từng PR).
- `deploy.yml` còn nhắc `v2/**`; dọn trong PR riêng (vùng deploy/CI, cần duyệt).
- Merge PR #169 lên production làm các trang chưa dựng chỉ còn khung tạm: chủ dự án đã chấp nhận.
