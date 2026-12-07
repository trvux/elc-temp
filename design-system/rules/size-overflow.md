# Luật kích thước, chiều rộng, chiều cao, overflow (bắt buộc)
CI: `audit.mjs` kiểm cuộn ngang, phần tử tràn khung, nội dung bị cắt, vùng bấm.

- Không cuộn ngang ở 320/390/820/1440. Không phần tử nào có `right > viewport` (trừ khi nằm trong vùng `overflow-x: auto` có chủ đích).
- Con của `grid`/`flex` có `min-w-0` (Pane đã có sẵn). Từ dài dùng `break-words`.
- Khối có chữ dùng `min-h-*`, không dùng `h-*` cố định. Chiều cao cả màn hình dùng `min-h-svh` (không `100vh`, vì thanh địa chỉ điện thoại).
- Bảng rộng bọc `overflow-x-auto` (component Table đã bọc). Bảng nhiều dòng: container có `max-h-svh overflow-auto`, header `sticky top-0`.
- Popup, menu, select có `min-w` đủ cho chữ dài tiếng Việt (menu thao tác `min-w-56`).
- Chữ cắt có chủ đích (`truncate`) phải kèm `title`.
- Ảnh có `width`/`height` hoặc `aspect-*` để không nhảy bố cục; `object-cover` cho ảnh trong khung cố định.
- Vùng bấm: tối thiểu 24px (WCAG 2.5.8, CI chặn); khuyến nghị 44px trên cảm ứng.
- Kiểm bằng trình duyệt thật ở nhiều độ rộng; `resize_window` không đổi được `innerWidth`, dùng `audit.mjs` hoặc iframe.
- Dev server: dùng `localhost` hoặc cấu hình `allowedDevOrigins` (Next 16 chặn hydrate qua `127.0.0.1` nếu không).
