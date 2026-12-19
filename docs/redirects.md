# Chuyển hướng (redirect) 308

**Status:** Đã triển khai 2026-11-06; từ routing 1.5 (07/12/2026) router của Next trả 308/410/404 từ sổ URL `urls`, nginx chỉ còn chuẩn hoá `/` cuối và www. Bộ cũ (`live.py`, timer `elc-nginx-live`, map nginx) đã xoá ở 1.6 (elc-temp#69). Nguồn dữ liệu của chuyển hướng là bảng `redirects` trong DB; quản lý ở **/admin/redirects**. `next.config.ts` không khai chuyển hướng.

## Cách hoạt động

```
Admin /admin/redirects ----+
                           v
   đổi slug của bài, sản phẩm, dịch vụ... ---> trigger SQL tự thêm dòng (source = auto)
                           |
                           v
                  bảng `redirects` -> sổ URL `urls` (Postgres, trigger)
                           |  NOTIFY
                           v
        elc-go đẩy bảng qua /routing-stream
                           v
        router của Next (giữ trong bộ nhớ, shared/lib/routing/) trả 308, 410 hoặc cho đi tiếp
```

Hiệu lực sau vài giây, không cần deploy. Mã trả về là **308** (vĩnh viễn, Google coi như 301).

## Việc thường làm

| Muốn | Làm |
|---|---|
| Đổi địa chỉ một trang | Sửa slug trong admin của trang đó. Chuyển hướng tự được tạo. Sau đó sửa các link nội bộ trỏ vào địa chỉ cũ (xem mục dưới) |
| Chuyển một địa chỉ cũ bất kỳ | /admin/redirects, "Thêm chuyển hướng" |
| Tạm tắt một chuyển hướng | Gạt công tắc "Bật" |
| Một địa chỉ cũ trả 410 mà muốn giữ | Thêm chuyển hướng cho nó (router trả 410 cho dòng `gone` của sổ URL) |

## Quy tắc tự bảo vệ

- Chuỗi chuyển hướng được làm phẳng: A tới B, B tới C thì A tới C. Vòng lặp bị từ chối khi lưu.
- Đổi slug rồi đổi ngược lại không tạo vòng lặp: dòng cũ bị xóa.
- Dòng có địa chỉ nguồn là **trang đang sống** không được áp dụng (sổ URL ghi trang đó là `live`). Đích không trả lời thì router cho đi tiếp, không 308 (`pass;target-not-found`).
- Mất kết nối tới elc-go thì router giữ bảng cuối cùng (bản lưu `~/.elc-routing/table.json`), không hết hạn.

## Sau khi đổi slug: sửa link nội bộ

Chuyển hướng giữ cho khách và Google không rơi vào 404, nhưng link nội bộ nên trỏ thẳng địa chỉ mới (đỡ một bước chuyển, đúng tín hiệu SEO). Link trong nội dung nằm trong JSON của `news.content`, `projects.description`, `services.content`, `pages.content`, `categories.content`.

## Chẩn đoán

```bash
curl -sI https://dienmayelc.com.vn/duong-dan-cu | grep -i "^HTTP\|^location\|^x-elc-route"
```

Trang **/admin/routing** có ô kiểm một URL và số đếm (elc-temp#67). Log quyết định: xem mục "Kiểm soát" bên dưới.

## Ma trận kiểm (sau khi đổi routing)

Chạy trên server, chỉ đọc: so câu trả lời mong đợi (từ bảng `urls` và danh sách trang tĩnh của bản build) với câu trả lời thật qua nginx và qua Next. Lệnh đầy đủ ở comment chốt của elc-temp#68 (cần `--static-routes` tải từ artifact của lần deploy cuối).

```bash
ssh vps-elc 'python3 -I - --stage after --static-routes /tmp/static-routes.txt ...' < scripts/routing-compare/matrix.py
```

Exit 0: không dòng nào lệch. 1: có dòng `LỆCH`. 2: không đọc được bảng.

## Router của Next: chế độ, bản lưu, cách tắt

Router của Next quyết redirect và 410 (server chạy `enforce` từ 07/12/2026).

| `ROUTING` | Router làm gì |
|---|---|
| `off` | không làm gì, không mở kết nối |
| `on` | chỉ ghi log quyết định |
| `enforce` | trả 308, 410, 404 dò quét và chặn `/agent-md/*` gọi từ ngoài (server đang chạy chế độ này) |

Chế độ nằm ở **biến Actions `ROUTING`** của repo (`off`, `on` hoặc `enforce`; giá trị khác thì deploy dừng trước `rsync`). Không đặt biến thì deploy ghi `on`, tức là hạ router về chỉ ghi log; deploy không bao giờ tự bật `enforce`. Mỗi lần deploy ghi lại `ecosystem.config.js` từ biến này (`scripts/deploy/write-ecosystem.py`), kể cả nhánh `pm2 delete && pm2 start` khi reload lỗi, nên deploy không đổi chế độ mà không ai đặt. Cũng từ file đó: một tiến trình, fork, như server đang chạy (cluster 2 quyết riêng sau 1.5).

Next nối `/routing-stream` ngay khi khởi động (`instrumentation.ts`, chạy ở runtime nodejs khi server lên, không chạy lúc `next build`), không đợi request đầu tiên: nếu không, sau `pm2 reload` ban đêm Go thấy không ai nghe quá 60 giây và báo `next_missing` giả (elc-temp#97). `ROUTING=off` hoặc thiếu `GO_API_URL` thì không nối.

Bảng nhận được lưu ở `~/.elc-routing/table.json` của user deploy (env `ROUTING_SNAPSHOT`), để Next khởi động lại khi API chết vẫn có bảng. Muốn bỏ bản lưu: xoá file rồi `pm2 reload`; API còn sống thì file được ghi lại ngay.

Nếu router gây lỗi:

- **Tắt, bật, đổi chế độ (cách chính, không cần PR):** `gh variable set ROUTING --body off -R u-huey/elc-temp` (hoặc `on`, `enforce`), rồi chạy lại deploy: Actions, Deploy to VPS, Run workflow trên `main`. Chạy lại là build, `rsync` và reload (khoảng 1 giây 502). Kiểm: `ss -tnp state established '( dport = :8090 )' | grep next-server` không còn dòng nào khi `off` và server rảnh.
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
| Router (308, 410, 404) | `shared/lib/routing/`, gọi từ `proxy.ts` |
| Cấu hình nginx (chỉ chuẩn hoá) | `deploy/nginx/after/`, thử bằng `deploy/nginx/test.sh` (Docker) |

Repo không còn nguồn chuyển hướng nào khác: `next.config.ts` và `shared/proxy.ts` không chuyển hướng. Chạy local thì URL cũ chỉ được chuyển khi có `GO_API_URL` và `ROUTING=enforce`.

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
