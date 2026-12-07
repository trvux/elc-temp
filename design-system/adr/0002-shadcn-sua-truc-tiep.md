# ADR-0002: Dùng shadcn làm nền và được sửa thẳng file component
- **Trạng thái:** Accepted (chủ dự án, 2026-12-07)
## Bối cảnh
Bản thiết kế đầu ghi "không sửa file gốc của shadcn". Chủ dự án chốt ngược lại: tải về dùng làm nền mặc định, tự sửa trong file để đúc ra ngôn ngữ riêng.
## Quyết định
Khởi tạo bằng `bunx shadcn create` (Base UI, bun, Lucide). Được sửa `components/ui/*`. Mọi thay đổi khai báo trong `ui.lock.json` kèm lý do. Không dùng `--overwrite`; `--dry-run` trước.
## Hệ quả
Đo ở spike: ngôn ngữ nằm ở token, file component chỉ lệch button ~10 dòng, card ~4, input 2, dialog 1 (còn lại nguyên bản). Rủi ro: `shadcn add` ghi đè file đã sửa (đã gặp thật: `add dialog` đòi ghi đè `button.tsx`) → chốt chặn `check-ui-drift.mjs`.
