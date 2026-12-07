# Quy trình shadcn và file component
- `components/ui/*` bắt nguồn từ shadcn (preset vega, Base UI), **được sửa thẳng** để đúc ngôn ngữ ELC (ADR 0002).
- Không bao giờ `--overwrite`. Luôn `shadcn add <x> --dry-run` trước. Khi CLI hỏi ghi đè file đã sửa: trả lời **không**.
- `ui.lock.json` ghi hash từng file và lý do tùy biến. `check-ui-drift.mjs` làm CI đỏ khi file đổi mà chưa khai báo. Sau khi cố ý đổi: sửa `customized`, cập nhật ADR, chạy `node v2/scripts/check-ui-drift.mjs --update`.
- Bản gốc để diff nằm ở `(bản gốc shadcn: chạy `bunx shadcn@latest add <x> --dry-run --diff`)`.
- Ưu tiên sửa **token** (`v2/app/globals.css`) hơn sửa file component. Hiện chỉ button, card, input, dialog bị sửa (~20 dòng).
- Thành phần mới dùng chung: thêm vào `components/patterns/`, không vào `ui/`.

## Sau mỗi `shadcn add` (bắt buộc)
1. Đổi `z-50` đúng vai trò (ADR-0011): menu/select/popover/hover-card/context-menu/menubar/navigation-menu/combobox thành `z-popover`; tooltip thành `z-tooltip`; chỉ dialog/alert-dialog/sheet/drawer giữ `z-50`; toast (sonner) dùng `z-toast`.
2. Bỏ `shadow-xs/sm/md/lg` (chỉ `shadow-surface`/`shadow-lift`/`shadow-float`, ADR-0013), bỏ màu viết thẳng, giữ radius theo token.
3. Ghi lý do vào `ui.lock.json` (`customized`), chạy `check-ui-drift --update`.
4. Chạy `check-design` (bắt `z-50` sai chỗ), thêm mẫu vào `/mau/*` nếu là lớp nổi mới (`audit-dialog` sẽ kiểm).
