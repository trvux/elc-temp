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

### Quét mọi URL (`sweep`)

Gọi từng đường dẫn qua nginx rồi qua Next, hai kiểu `Accept` (`*/*`, `text/markdown`), đọc quyết định của router trong log pm2 theo mã `elc_cmp`. Nguồn đường dẫn: file kiểm kê (`scripts/url-inventory`), bảng `urls`, access log nginx (cần log phủ ít nhất 7 ngày). Chỉ đọc; chạy khi vắng khách, tối đa 4 luồng.

```bash
python3 scripts/url-inventory/inventory.py run --out /tmp/urls.csv
scp /tmp/urls.csv vps-elc:/tmp/urls.csv
ssh vps-elc 'python3 -I - sweep --inventory /tmp/urls.csv --approved <lý do,lý do>' < scripts/routing-compare/compare.py
ssh vps-elc 'rm /tmp/urls.csv'
```

`--limit 200` chạy thử. `--pause` (mặc định 1 giây) nghỉ giữa các lô 200 đường dẫn; `--slow` (mặc định 2 giây) dừng khi Next trả lời chậm (trung vị của lô); `--breaker` dừng khi lỗi liên tiếp. Exit 0: mọi chỗ lệch thuộc lý do đã duyệt. 1: còn lý do chưa duyệt, hoặc có `live_broken`, `live_not_200`, `unexplained` (ba lý do này không duyệt được). 2: không đo được (log nginx ngắn, log pm2 bị xoay, router không ghi dòng đối chứng, nginx hay Next hỏng hoặc chậm, lỗi bất ngờ, hoặc hơn `--max-errors` request không đo được; các request lỗi lẻ vẫn được in).

| Lý do | Nghĩa |
|---|---|
| `no_row` | nginx 410, router cho đi tiếp, Next 404: đường dẫn không có dòng nào trong `urls` |
| `undecided`, `draft` | như trên, dòng `undecided`, hoặc `draft` không `keep_gone` |
| `uppercase` | nginx 410 vì có chữ hoa; router không phân biệt, Next trả 404 |
| `probe_pattern` | router trả 404 ngắn cho mẫu dò quét (`.php`, `.env`, `/.git/`, `wp-`) |
| `static_route`, `slash_variant` | route của code (file `public/`, trang tĩnh, kể cả `/api/*`, `/admin/*`) hoặc dạng `/x/`, nginx 410 nhưng Next mở được. Hai nhóm này rộng: duyệt tên là duyệt cả nhóm, nên xem ví dụ in ra |
| `admin_prefix` | đường dẫn bắt đầu bằng `/admin` nhưng không phải `/admin/...` (`/admin-sdk.json`, `/administrator/...`): nginx 410, Next chuyển về `/login` vì cổng phiên khớp mọi đường dẫn bắt đầu bằng `/admin` |
| `double_slash` | đường dẫn có `//`: nginx 410, Next tự chuẩn hoá bằng 308 trước khi router thấy; hoặc đường bắt đầu bằng `//` mà router để qua (`pass`), nginx và Next cùng 3xx về đường đã gộp `//` (cùng query, khác nhau nhiều nhất ở `/` cuối) (nginx bỏ `/` cuối trước, Next gộp `//` trước) |
| `agent_md_external` | `/agent-md/*` gọi từ ngoài: ở chế độ chỉ ghi log vẫn đi tiếp, ở `enforce` sẽ 404 |
| `markdown_twin`, `alias_not_in_ledger`, `static_collision`, `image_extension` | như bước 0.3 (nguồn NFD còn lệch thì ra `unexplained`) |
| `nginx_only` | nginx trả 400, 403, 405, 444 trước khi tới Next |
| `server_error` | Next trả 5xx (ví dụ đường dẫn mã hoá hỏng, elc-temp#80) |
| `live_broken` | nginx 200 mà router sẽ 308, 404 hoặc 410 |
| `live_not_200` | nginx 200 mà Next không trả 200 |

## Router của Next: chế độ, bản lưu, cách tắt

nginx vẫn là bên quyết redirect và 410; router của Next hiện chỉ ghi log.

| `ROUTING` | Router làm gì |
|---|---|
| `off` | không làm gì, không mở kết nối |
| `on` | chỉ ghi log quyết định (server đang chạy chế độ này) |
| `enforce` | trả 308, 410, 404 dò quét và chặn `/agent-md/*` gọi từ ngoài. **Chưa đặt trên server trước bước 1.5** |

Chế độ nằm ở **biến Actions `ROUTING`** của repo (`off`, `on` hoặc `enforce`; giá trị khác thì deploy dừng trước `rsync`). Không đặt biến thì deploy ghi `on`, đúng trạng thái hiện tại; deploy không bao giờ tự bật `enforce`. Mỗi lần deploy ghi lại `ecosystem.config.js` từ biến này (`scripts/deploy/write-ecosystem.py`), kể cả nhánh `pm2 delete && pm2 start` khi reload lỗi, nên deploy không đổi chế độ mà không ai đặt. Cũng từ file đó: một tiến trình, fork, như server đang chạy (cluster 2 quyết riêng sau 1.5).

Next nối `/routing-stream` ngay khi khởi động (`instrumentation.ts`, chạy ở runtime nodejs khi server lên, không chạy lúc `next build`), không đợi request đầu tiên: nếu không, sau `pm2 reload` ban đêm Go thấy không ai nghe quá 60 giây và báo `next_missing` giả (elc-temp#97). `ROUTING=off` hoặc thiếu `GO_API_URL` thì không nối.

Bảng nhận được lưu ở `~/.elc-routing/table.json` của user deploy (env `ROUTING_SNAPSHOT`), để Next khởi động lại khi API chết vẫn có bảng. Muốn bỏ bản lưu: xoá file rồi `pm2 reload`; API còn sống thì file được ghi lại ngay.

Nếu router gây lỗi:

- **Tắt, bật, đổi chế độ (cách chính, không cần PR):** `gh variable set ROUTING --body off -R trvux/elc-temp` (hoặc `on`, `enforce`), rồi chạy lại deploy: Actions, Deploy to VPS, Run workflow trên `main`. Chạy lại là build, `rsync` và reload (khoảng 1 giây 502). Kiểm: `ss -tnp state established '( dport = :8090 )' | grep next-server` không còn dòng nào khi `off` và server rảnh.
- **Tắt ngay trên server, không đợi build:** `cd /var/www/elc-tem`, sửa `"ROUTING"` trong `env` của `ecosystem.config.js` (file chứa secret, đừng in ra), rồi `pm2 reload ecosystem.config.js --update-env && pm2 save` (`save` để reboot không mất; file dump chứa secret, giữ quyền `600`). **Lần deploy kế tiếp ghi đè** bằng giá trị của biến Actions: đặt biến cho khớp, không thì router đổi chế độ lúc deploy.
- **Quay lại hẳn:** revert PR của router. Matcher của Proxy vẫn chạy khi tắt, nên lỗi do matcher chỉ hết khi revert.

Đã thử trên production 2026-12-06: tắt, bật qua reload, và reload từ file không có `ROUTING` (biến vẫn còn). Mỗi lần reload (pm2 chạy một tiến trình, elc-temp#18) có khoảng 1 giây trả 502, bật hay tắt router đều vậy.

## Kiểm soát: header `x-elc-route` và log (elc-temp#67, lát nhỏ nhất)

Mỗi quyết định của router giải thích được bằng `curl -I`, không cần đọc file nginx.

```bash
curl -sI https://dienmayelc.com.vn/duong-dan-cu | grep -i "^HTTP\|^location\|^x-elc-route"
```

Giá trị: `<quyết định>;<luật>;v=<phiên bản bảng>`, một dòng ASCII, **không có đường dẫn hay query**. Phiên bản là 12 ký tự hex elc-go gửi; giá trị lạ bị lọc và cắt còn 12 ký tự.

| Header | Nghĩa |
|---|---|
| `308;redirect;v=…` | redirect trong bảng |
| `410;gone;v=…` | dòng `gone` (hoặc `draft` còn `keep_gone`; header không phân biệt hai loại này) |
| `404;probe;v=…` | mẫu dò quét (`.php`, `.env`, `/.git/`, `wp-`) |
| `404;hidden;v=-` | đường nội bộ bị che khỏi bên ngoài (không đọc bảng nên `v=-`) |
| `400;bad-encoding;v=…` | đường dẫn mã hoá hỏng (`/%E0%A4%A`): Proxy trả 400 trước khi tới Next |
| `pass;static;v=…` | trang tĩnh của `app/` hoặc file `public/`: đi tiếp |
| `pass;live;v=…` | dòng `live`: đi tiếp |
| `pass;unknown;v=…` | không có trong bảng: đi tiếp, Next trả 404 nếu không có trang |
| `pass;target-not-found;v=…` | có redirect nhưng đích không trả lời: đi tiếp, không 308 |

- Chỉ có ở **`ROUTING=enforce`**. Ở `on` (chỉ ghi log) phản hồi của khách không đổi một byte; `tests/standalone` so từng header, cookie và body với `ROUTING=off` (cả với đường đi tiếp ở `enforce`, trừ chính `x-elc-route`).
- Header `pass;…` đi trên **mọi phản hồi của Next** mà router cho đi tiếp: trang, API, 404 của Next, redirect đăng nhập 307 của `/admin`, POST, Server Action, RSC. Matcher của Proxy chỉ loại `_next/`, `images/`, `logo/`, `brands/`, `fonts/`, `api/inquiries/files`; các đường đó không có header.
- **Không có header** khi router không quyết gì: `ROUTING` là `off` hoặc `on`, chưa có bảng, không đọc được bản build, thiếu `GO_API_URL`, request có `x-elc-internal-md` (Markdown handler tự gọi chính nó), `/agent-md/*` gọi nội bộ (từ `localhost`), hoặc router gặp lỗi (khối `catch`, cho đi tiếp). Gắn header lỗi thì phản hồi vẫn đi tiếp không có header.
- Nếu một lớp cache (Cloudflare) trả lại phản hồi thì header là của lần Next trả phản hồi đó, có thể mang phiên bản bảng cũ.
- Log: mỗi quyết định không phải "cho đi tiếp" có một dòng JSON trên stdout (pm2), thêm trường `rule` (`redirect`, `gone`, `probe`, `target-not-found`) cùng `decision`, `version`, `instance`; `dryRun:false` ở `enforce`. Số dòng không đổi so với trước: không thêm dòng cho đường đi tiếp. Đường nội bộ bị che (`404;hidden`) chỉ có header, chưa có dòng log.
- **Chưa làm** (#67 còn mở): trang `/admin/routing`, ô kiểm URL, 20 đường 410 nhiều nhất, bộ đếm theo phút.

## Cổng deploy: trang tĩnh bị mất

Mỗi lần deploy, trước `rsync`, `scripts/deploy/gate.sh` so danh sách trang tĩnh của bản build (`static-routes.ts`) với artifact `static-routes` của lần deploy thành công trước. Trang mất mà đường dẫn chưa nằm trong `redirects`, `gone` hay `live` của bảng thì deploy dừng, in tên trang: thêm redirect (hoặc dòng `gone`) trong admin rồi chạy lại. Route có tham số (`[id]`) chỉ được nêu tên, không chặn. File trong `public/` (ảnh, font, pdf...) bị xoá hay đổi tên chỉ in `asset removed`, không chặn.

- Bảng lấy qua phiên SSH deploy: một `curl` chỉ đọc sự kiện `table` đầu tiên của `127.0.0.1:8090/routing-stream`, tối đa 10 giây. Chỉ hỏi server khi có trang bị mất. Không đọc được bảng thì deploy dừng (exit 2), không cho đi tiếp.
- Lối thoát: Actions, Deploy to VPS, Run workflow, bật `skip_gate`. Bắt buộc điền `skip_reason`; chỉ dùng khi đã tự kiểm tay; lý do được in thành cảnh báo trong run.
- Thử không deploy: workflow `Deploy gate dry run` (chạy tay, chọn branch), chỉ build và chạy cổng, không `rsync`, không reload. Dùng với branch cố ý xoá một trang: kỳ vọng đỏ và nêu tên trang.
- `ci.yml` chạy cùng script ở chế độ `--report` cho PR: nêu trang bị mất, không bao giờ chặn. PR không có khoá SSH nên không đọc bảng; việc kiểm bảng nằm ở deploy.
- Logic so sánh: `scripts/deploy-gate.ts`, test `__tests__/deploy-gate.test.ts`, `__tests__/deploy-gate-script.test.ts`.

## Mã nguồn

| Phần | Vị trí |
|---|---|
| Module Go (domain, use-case, API `/admin/redirects`) | repo `elc-go`, `internal/redirect/` |
| Bảng và trigger | `internal/redirect/migrations/` `000001` đến `000004`; sổ URL `urls` và luật “đường dẫn nào sống” ở `000003`, `000004` (chạy tự động khi deploy) |
| Giao diện admin | `modules/redirect/`, `app/(admin)/admin/(dashboard)/redirects/` |
| Sinh map nginx | `scripts/nginx-live/live.py` (`--redirects-out`), test: `python3 -m unittest scripts/nginx-live/test_live.py` |
| Nhập file cũ vào DB (đã chạy một lần) | `scripts/nginx-live/import_legacy_redirects.py` |
| Đưa `live.py` lên server | tự động khi deploy (`scripts/nginx-live/install-live.sh`, bản trước giữ ở `live.py.prev`). Timer `elc-nginx-live.timer` đã tắt hoặc mask thì deploy chỉ đặt file, không chạy service |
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
