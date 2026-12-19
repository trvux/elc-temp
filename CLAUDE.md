# Luật cho AI

Làm theo [CONTRIBUTING.md](CONTRIBUTING.md). Thêm:

- Trình hiện trạng và cách định sửa, chờ đồng ý rồi mới sửa code.
- Không merge PR, không push `main`.
- Ghi rõ cái gì đã kiểm, cái gì chưa.
- Giải thích bằng lời đơn giản; người dùng phải hiểu được thay đổi.

## Định tuyến URL đã có pattern, bắt buộc tuân theo

Áp dụng khi chạm tới slug, đường dẫn, redirect, 308/410, bảng `urls`, `slug_registry`, `proxy.ts`, route trong `app/`, trigger URL, nginx, sitemap, noindex.

Đọc trước khi sửa: [elc-go `docs/architecture/routing/`](https://github.com/u-huey/elc-go/tree/main/docs/architecture/routing) (thiết kế, ba ADR; ADR 0003 sửa một phần thiết kế). Việc theo lát và tiến độ: u-huey/elc-temp#64.

1. Một nguồn sự thật: bảng `urls`. Không thêm danh sách URL hay redirect ở nơi khác.
2. Trùng đường dẫn giữa các nội dung do database chặn; route của code thắng trong Next (database không biết route của code). Kiểm ở form hay API chỉ để báo sớm.
3. Đổi dữ liệu: trigger, `NOTIFY`, Go đẩy, Next giữ trong bộ nhớ. Không thêm script định kỳ hay timer.
4. Hỏng thì dùng bản cuối, không hết hạn. Không có bảng thì cho đi tiếp, không trả 410. URL không có trong bảng: Next trả 404; 410 chỉ cho dòng `gone`, hoặc `draft` còn `keep_gone`.
5. Mỗi quyết định giải thích được: header, log, trang kiểm URL.
6. Đổi tiền tố hay route: kèm migration và redirect trong cùng thay đổi.

Từ 1.6 (elc-temp#69): `live.py`, timer và map nginx đã xoá; nginx chỉ chuẩn hoá `/` cuối và www, không thêm luật URL vào nginx. Muốn làm khác: viết ADR mới, chờ chủ dự án duyệt.

## Thiết kế lại frontend: nguồn sự thật là `design-system/`

> **Ba bản, đừng nhầm (ADR-0019):** FE cũ (`app/`, `shared/components/{ui,molecules,organisms}`), `v2/` (đóng băng từ 2026-12-08, chỉ tham khảo) và **FE mới = `shared/components/rex/` + `shared/styles/rex.css`** (đang làm, bật bằng cookie). Việc giao diện mới dùng token và component của FE mới; phần dưới nhắc `v2/` là lịch sử và cách làm của các chốt chặn.

Mọi việc giao diện của app mới `v2/` (trang, component, màu, chữ, layout, giọng văn UI) bắt đầu bằng đọc `design-system/README.md`, rồi `PRINCIPLES.md`, `DESIGN.md`, `rules/`. Mã và token ở `v2/` (`v2/app/globals.css` là nguồn duy nhất của token).

1. Học cơ chế của trang tham chiếu, không sao chép bố cục (`PRINCIPLES.md` mục 1, ADR 0006).
2. Dùng `v2/components/patterns/`; trang chỉ ghép, không tự dựng khối bằng className (ADR 0005). Token là luật: không màu viết thẳng, không giá trị Tailwind tùy ý, không icon ngoài Lucide.
3. HTML ngữ nghĩa, kích thước, overflow bắt buộc. Trước khi xin review chạy `cd v2 && bun run verify` và `bun run selftest`.
4. Đổi quyết định hay token: viết ADR mới trong `design-system/adr/`, chờ chủ dự án duyệt. Thiếu thứ gì trong `design-system/` thì dừng, ghi vào `GAPS.md` rồi ngồi lại với chủ dự án.
