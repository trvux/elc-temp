# Chuyển hướng (redirect) 308

**Status:** Đã triển khai 2026-11-06. Nguồn dữ liệu duy nhất là bảng `redirects` trong DB; quản lý ở **/admin/redirects**. `next.config.ts` không khai chuyển hướng: nginx trả 410 cho đường dẫn không sống trước khi tới Next.

## Cách hoạt động

```
Admin /admin/redirects ----+
                           v
   đổi slug của bài, sản phẩm, dịch vụ... ---> trigger SQL tự thêm dòng (source = auto)
                           |
                           v
                  bảng `redirects` -> sổ URL `urls` (Postgres)
                           |
        mỗi 2 phút: scripts/nginx-live/live.py (systemd timer trên VPS)
                           v
        /etc/nginx/conf.d/elc-redirects.conf  (map $uri $elc_redir)
                           v
        nginx trả 308 trước cả allowlist 410 và trước Next.js
```

Hiệu lực sau tối đa 2 phút, không cần deploy. Mã trả về là **308** (vĩnh viễn, Google coi như 301).

## Việc thường làm

| Muốn | Làm |
|---|---|
| Đổi địa chỉ một trang | Sửa slug trong admin của trang đó. Chuyển hướng tự được tạo. Sau đó sửa các link nội bộ trỏ vào địa chỉ cũ (xem mục dưới) |
| Chuyển một địa chỉ cũ bất kỳ | /admin/redirects, "Thêm chuyển hướng" |
| Tạm tắt một chuyển hướng | Gạt công tắc "Bật" |
| Một địa chỉ cũ trả 410 mà muốn giữ | Thêm chuyển hướng cho nó (nginx trả 410 cho mọi đường dẫn không còn trong DB) |

## Quy tắc tự bảo vệ

- Chuỗi chuyển hướng được làm phẳng: A tới B, B tới C thì A tới C. Vòng lặp bị từ chối khi lưu.
- Đổi slug rồi đổi ngược lại không tạo vòng lặp: dòng cũ bị xóa.
- Dòng có địa chỉ nguồn là **trang đang sống** không được áp dụng (sổ URL ghi trang đó là `live`). `live.py` bỏ qua (và ghi log) dòng có đích **không sống** (sẽ chuyển vào 410), và dòng bị vòng lặp.
- Nếu DB trả 0 chuyển hướng trong khi file cũ có hơn 50 dòng, `live.py` giữ file cũ thay vì xóa sạch.
- Ghi file, `nginx -t`, reload, kiểm tra trang chủ trả 200; sai thì khôi phục cả hai file.

## Sau khi đổi slug: sửa link nội bộ

Chuyển hướng giữ cho khách và Google không rơi vào 404, nhưng link nội bộ nên trỏ thẳng địa chỉ mới (đỡ một bước chuyển, đúng tín hiệu SEO). Link trong nội dung nằm trong JSON của `news.content`, `projects.description`, `services.content`, `pages.content`, `categories.content`.

## Chẩn đoán

```bash
ssh vps-elc 'journalctl -u elc-nginx-live -n 20 --no-pager'        # lịch sử các lần chạy, dòng "skipped redirect ..."
ssh vps-elc 'grep -c "\" \"" /etc/nginx/conf.d/elc-redirects.conf'  # số dòng đang áp dụng (mỗi quy tắc 2 dòng)
curl -sI https://dienmayelc.com.vn/duong-dan-cu | grep -i "^HTTP\|^location"
```

## So router của Next với nginx

Router trong Next mới chỉ ghi log. Lệnh sau chạy trên server, chỉ đọc: gửi mọi nguồn redirect đã biết qua nginx và Next, in từng chỗ lệch kèm lý do. Chạy giờ vắng.

```bash
ssh vps-elc 'python3 -I - --approved <lý do,lý do>' < scripts/routing-compare/compare.py
```

Exit 0: mọi chỗ lệch thuộc lý do đã duyệt. 1: còn lý do chưa duyệt. 2: không đo được.

## Router của Next: chế độ, bản lưu, cách tắt

nginx vẫn là bên quyết redirect và 410; router của Next hiện chỉ ghi log.

| `ROUTING` | Router làm gì |
|---|---|
| `off` | không làm gì, không mở kết nối |
| `enforce` | trả 308, 410, 404 dò quét và chặn `/agent-md/*` gọi từ ngoài. **Chưa đặt trên server trước bước 1.5** |
| không đặt, hoặc giá trị khác (server đang là `on`) | chỉ ghi log quyết định |

Bảng nhận được lưu ở `~/.elc-routing/table.json` của user deploy (env `ROUTING_SNAPSHOT`), để Next khởi động lại khi API chết vẫn có bảng. Muốn bỏ bản lưu: xoá file rồi `pm2 reload`; API còn sống thì file được ghi lại ngay.

Nếu router gây lỗi:

- **Tắt ngay trên server:** `cd /var/www/elc-tem`, thêm `"ROUTING": "off"` vào `env` trong `ecosystem.config.js` (file chứa secret, đừng in ra), rồi `pm2 reload ecosystem.config.js --update-env && pm2 save` (`save` để reboot không mất; file dump chứa secret, giữ quyền `600`). Kiểm: `ss -tnp state established '( dport = :8090 )' | grep next-server` không còn dòng nào khi server rảnh.
- **Bật lại:** đặt `"ROUTING": "on"`, reload và `pm2 save`. Xoá dòng là **không đủ**: pm2 giữ biến cũ khi reload từ file không có nó, nên deploy (ghi lại file rồi reload) không tự bật lại. Chỉ khi reload lỗi, deploy mới `pm2 delete` rồi `start`, lúc đó biến mất.
- **Quay lại hẳn:** revert PR của router. Matcher của Proxy vẫn chạy khi tắt, nên lỗi do matcher chỉ hết khi revert.

Đã thử trên production 2026-12-06: tắt, bật qua reload, và reload từ file không có `ROUTING` (biến vẫn còn). Mỗi lần reload (pm2 chạy một tiến trình, elc-temp#18) có khoảng 1 giây trả 502, bật hay tắt router đều vậy.

## Mã nguồn

| Phần | Vị trí |
|---|---|
| Module Go (domain, use-case, API `/admin/redirects`) | repo `elc-go`, `internal/redirect/` |
| Bảng và trigger | `internal/redirect/migrations/` `000001` đến `000004`; sổ URL `urls` và luật “đường dẫn nào sống” ở `000003`, `000004` (chạy tự động khi deploy) |
| Giao diện admin | `modules/redirect/`, `app/(admin)/admin/(dashboard)/redirects/` |
| Sinh map nginx | `scripts/nginx-live/live.py` (`--redirects-out`), test: `python3 -m unittest scripts/nginx-live/test_live.py` |
| Nhập file cũ vào DB (đã chạy một lần) | `scripts/nginx-live/import_legacy_redirects.py` |
| Đưa `live.py` lên server | tự động khi deploy (`scripts/nginx-live/install-live.sh`, bản trước giữ ở `live.py.prev`) |
| Cài timer | `deploy/nginx/install-timer.sh` |

Repo không còn nguồn chuyển hướng nào khác: `next.config.ts` và `shared/proxy.ts` không chuyển hướng. Chạy local (không có nginx) thì URL cũ không được chuyển.

## Kiểm kê URL

Một bảng cho mọi URL hệ thống biết (DB, bảng `redirects`, sitemap, Search Console) và mã mỗi URL đang trả. Chỉ đọc; file kết quả để ngoài git.

```bash
python3 scripts/url-inventory/inventory.py run --out /tmp/truoc.csv   # khoảng 4 phút
python3 scripts/url-inventory/inventory.py diff /tmp/truoc.csv /tmp/sau.csv
```

| Cờ | Nghĩa |
|---|---|
| `live-not-200` | Đã xuất bản nhưng không trả 200 |
| `sitemap-not-200` | Có trong sitemap nhưng không trả 200 |
| `undecided` | Đã xoá hoặc ẩn, chưa có redirect: cần quyết giữ 410 hay chuyển |
| `redirect-to-not-200` | Chuyển hướng tới trang không trả 200 (gồm cả chuỗi hai bước) |
| `unknown-to-db` | Search Console có, DB và `redirects` không biết |
| `probe-failed` | Không đo được, chạy lại |

`--gsc file.json` nhận danh sách dòng Search Console nhóm theo trang.
