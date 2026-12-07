# Xoay vòng log PM2 (elc-temp#67)

Router ghi một dòng JSON cho mỗi 308, 410, 404 dò quét (`shared/lib/routing/route.ts`). Không xoay thì
`/root/.pm2/logs/elc-tem-out.log` lớn mãi. Cài một lần trên VPS, là việc ghi production: hỏi chủ dự án trước.

```sh
[vps] pm2 install pm2-logrotate
[vps] pm2 set pm2-logrotate:max_size 50M      # xoay khi file quá 50 MB
[vps] pm2 set pm2-logrotate:retain 14         # giữ 14 file cũ
[vps] pm2 set pm2-logrotate:compress true     # file cũ nén .gz
[vps] pm2 set pm2-logrotate:rotateInterval '0 0 * * *'   # và xoay mỗi ngày lúc 0 giờ
[vps] pm2 conf pm2-logrotate                  # kiểm lại
```

Kiểm: `ls -la /root/.pm2/logs/` sau 0 giờ có file cũ dạng `elc-tem-out__<ngày>.log.gz`; `pm2 jlist`
thấy `elc-tem` không tăng số restart. Chưa thử trên VPS: tên file và số restart kiểm lúc cài.

Sau khi cài, lệnh đếm trong `deploy/1.5-runbook.md` phải đọc cả file đã xoay:
`zgrep -c '<chuỗi>' /root/.pm2/logs/elc-tem-*` thay cho `grep -c`.

Bộ đếm ở `/admin/routing` nằm trong bộ nhớ, không đọc log: xoay log không ảnh hưởng, restart thì về 0.
