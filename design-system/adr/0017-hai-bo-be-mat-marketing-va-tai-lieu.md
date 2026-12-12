# ADR-0017: hai bộ bề mặt (nền ngoài + pane) theo loại trang, như Rex
- **Trạng thái:** Proposed, chờ chủ dự án duyệt (2026-12-12). Số đo do chủ dự án đọc từ superlogical.com và đã đối chiếu trên trang trước khi viết.
- **Bổ sung:** token màu gốc `--paper`, `--pane` của `shared/styles/rex.css` (ADR-0015 mục token); không đổi `--ink`.

## Bối cảnh
Rex không dùng một cặp nền cố định cho cả site, mà đổi cặp (nền ngoài, pane) theo loại trang nhưng vẫn nhất quán trong từng loại:

| Loại trang | Sáng: nền ngoài / pane | Tối: nền ngoài / pane |
|---|---|---|
| Quảng bá (`/rex`) | `#FFFFFF` / `#F2F2F1` | `#0C0E0B` / `#191B18` |
| Tài liệu (`/rex/docs/...`) | `#F5F5F4` / `#FFFFFF` | `#10120F` / `#181C17` |

Quảng bá: pane xám trên nền trắng (sáng) và pane sáng hơn nền (tối). Tài liệu: nền xám nhạt và pane trắng (sáng). Trước đây `rex.css` chỉ có bộ "tài liệu", nên trang chủ dùng sai bộ (nền `#F5F5F4`, pane trắng).

## Quyết định
1. Giữ bộ "tài liệu" làm mặc định (`--paper`, `--pane` trong `html:has([data-ui="rex"])`), sửa pane tối từ `#191B18` thành `#181C17` theo số đo.
2. Thêm bộ "quảng bá" bật bằng thuộc tính `data-surface="marketing"` trên vùng nội dung trang: `html:has([data-surface="marketing"])` đặt `--paper: #FFFFFF; --pane: #F2F2F1`; bản tối `--paper: #0C0E0B; --pane: #191B18`.
3. Chỉ trang chủ đánh dấu `marketing` lúc này. Trang khác (sản phẩm, dịch vụ, dự án, tin tức) chọn bộ khi làm tới; chưa chọn thì dùng bộ "tài liệu".
4. Mọi màu phụ (viền, chữ xám, nút) vẫn suy từ `--paper`, `--ink`, `--pane` nên tự theo cả hai bộ. Không viết màu cứng trong component.

## Hệ quả
- Một thuộc tính mới (`data-surface`) và hai dòng token. Thêm loại trang mới thì thêm một giá trị, không thêm màu viết thẳng.
- Chưa kiểm tương phản `contrast-stage` cho bộ "quảng bá" (chữ xám `--muted-foreground` trên pane `#F2F2F1`); cần chạy trước khi duyệt.
