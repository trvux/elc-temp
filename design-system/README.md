# design-system: nguồn sự thật duy nhất cho frontend ELC

**Mọi việc về giao diện (trang, component, màu, chữ, layout, nội dung giao diện) phải bắt đầu bằng việc đọc thư mục này.** Không có nguồn thứ hai. Nếu code và thư mục này mâu thuẫn, thư mục này đúng, trừ khi có ADR mới được duyệt thay đổi nó.

## Đọc cái nào: FE cũ, `v2/` hay FE mới (ADR-0019)
| | Mã | Token | Trạng thái |
|---|---|---|---|
| FE cũ | `app/`, `shared/components/{ui,molecules,organisms}` | `app/globals.css` | chạy production |
| `v2/` | `v2/` | `v2/app/globals.css` | **đóng băng từ 2026-12-08**, chỉ tham khảo; giữ các script `check-*` |
| **FE mới (rex)** | `shared/components/rex/` | **`shared/styles/rex.css`** | **đang làm**, bật bằng cookie, merge từng trang (elc-temp#171) |
Việc giao diện mới: đọc cột "FE mới". Các mục dưới đây nhắc `v2/` là mô tả lịch sử và cách làm của chốt chặn; token và component của FE mới nằm ở cột "FE mới".

## Đọc theo thứ tự
1. `PRINCIPLES.md`: các nguyên tắc không thương lượng (làm giống Rex về cơ chế và cấu trúc, không chép tài sản và nội dung, ADR-0012; một nguồn duy nhất; token là luật).
2. `DESIGN.md`: bản thiết kế hiện hành (khách hàng, ngôn ngữ thiết kế 17 mục, kiến trúc, quy trình, lát cắt, việc còn mở).
3. `rules/`: luật bắt buộc chi tiết, CI chặn (nhớ `ui-stability.md`: các thứ ngoài kích thước cũng phá UI; `color-balance.md`: ba hàng rào màu, đã chốt theo Rex; **`interaction-motion.md`: hằng số chuyển động và luật tương tác, header, menu, tìm kiếm, hover, 404, sáng/tối, theo Rex, ADR-0012**).
4. `v2/app/globals.css`: giá trị thật của ngôn ngữ thiết kế. **Đây là file duy nhất định nghĩa màu, bo góc, thang chữ, chuyển động.**
5. `adr/`: lý do của từng quyết định lớn. Muốn đổi quyết định thì viết ADR mới.
6. `v2/`: mã chạy được chứng minh thiết kế khả thi, và chứa các chốt chặn CI. Cách dùng component dùng chung nằm ở đây.
7. `ia/`: kiến trúc thông tin (trạng thái: chưa xong, xem file).
8. `pending/DECISIONS.md`: những gì đang chờ chủ dự án quyết. **Không tự quyết thay.** `GAPS.md`: những gì chưa có; **gặp thứ không có thì dừng và ngồi lại** (PRINCIPLES mục 7).
9. `research/`: bằng chứng và nghiên cứu (khách hàng, GA4/GSC, cơ chế Rex, bản xem trước HTML). Chỉ để tham khảo, không phải đặc tả.
10. `history/`: nhật ký quyết định theo thời gian. Chỉ để truy vết.

## Trước khi viết một dòng frontend
- Đã đọc mục 1–4 chưa? Chọn component theo `rules/chon-component.md` (ADR-0014): **control đơn lẻ dùng thẳng `components/ui/`** (shadcn đã sửa theo token Rex); **khối ghép** dùng `components/patterns/`. Có sẵn thì dùng, không tự dựng.
- Kiểu dáng lệch Rex: sửa ở `components/ui/` (một nơi, ghi `ui.lock.json`). Khối ghép mới: thêm vào `patterns/`, không viết tại trang; **không** tạo vỏ bọc 1-1 quanh một component `ui/`.
- Chạy các chốt chặn trước khi xin review: `check-design`, `check-reuse`, `check-ui-drift`, `check-diacritics`, `audit`, `audit-ux`, `contrast-stage`, `check-balance`. Trong `v2/` gom thành `bun run verify` (đo trên bản dựng thật), và `bun run selftest` chứng minh từng chốt chặn đỏ đúng luật trên ca sai (PRINCIPLES mục 8).
- **Mã và token nằm ở `v2/`** (repo elc-temp): `v2/app/globals.css` là nguồn duy nhất của màu, bo góc, thang chữ, chuyển động; `v2/components/ui/` là shadcn đã sửa theo token (dùng thẳng), `v2/components/patterns/` là tầng khối ghép; `v2/scripts/` là các chốt chặn CI (`bun run verify`, `bun run selftest`). Thư mục này chỉ giữ LUẬT và LÝ DO (tài liệu), không giữ bản sao mã.
- Đụng file trong `components/ui/` hoặc `tokens/`: phải cập nhật `ui.lock.json`/ADR, và PR phải nói rõ.

## Quy trình (trích `ELC/CLAUDE.md`)
Issue → branch ngắn → PR nhỏ (`Closes #N`, `Part of #<epic>`) → agent review đạt → chủ dự án bảo mới squash merge. Việc phát sinh là sub-issue của task đang làm.

## Theo dõi công việc
Epic **u-huey/elc-temp#111** (sub-issue #112–#121) và GitHub Project **https://github.com/users/u-huey/projects/6** là nơi duy nhất quản lý tiến độ; không tạo bảng khác. Mỗi PR ghi `Part of #111`.

## Trạng thái
Nền móng đã khóa v1 (token, luật, chốt chặn). **Bố cục từng trang chưa khóa**: phải rút từ IA, xem `ia/README.md`.
