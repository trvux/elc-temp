#!/usr/bin/env bash
# Chạy trên VPS (deploy.yml): thay live.py bằng bản mới rồi chạy thử một lần.
# Chạy lỗi thì trả bản cũ về. Dùng: install-live.sh <file-mới>
set -euo pipefail
new=$1
cur=${LIVE_DIR:-/opt/elc/nginx-live}/live.py

# Chép ra file tạm rồi đổi tên: timer không bao giờ thấy file dở, đứt giữa chừng thì file cũ còn nguyên.
put() {
  cp -p "$1" "$2.tmp"
  chmod 0755 "$2.tmp"
  mv -f "$2.tmp" "$2"
}

changed=0
if ! cmp -s "$new" "$cur"; then
  put "$cur" "$cur.prev"
  put "$new" "$cur"
  changed=1
fi
rm -f "$new"

# Timer đã tắt hay mask (sau bước 1.5 nginx không đọc file live.py sinh nữa): không chạy service,
# kẻo mỗi lần deploy sinh lại conf.d và reload nginx. File live.py mới vẫn được đặt vào chỗ.
if ! systemctl is-enabled --quiet elc-nginx-live.timer && ! systemctl is-active --quiet elc-nginx-live.timer; then
  echo "elc-nginx-live.timer đã tắt: không chạy elc-nginx-live.service"
  exit 0
fi

# Timer đang chạy dở bằng bản cũ thì `start` chỉ nhập vào lượt đó: đợi nó xong (service giới hạn 120 giây).
for _ in $(seq 130); do
  [ "$(systemctl show -p ActiveState --value elc-nginx-live.service)" = activating ] || break
  sleep 1
done

rc=0
systemctl start elc-nginx-live.service || rc=$?
journalctl -u elc-nginx-live -n 10 --no-pager || true
if [ "$rc" != 0 ] && [ "$changed" = 1 ]; then
  put "$cur.prev" "$cur"
  echo "live.py mới chạy lỗi, đã trả bản cũ" >&2
fi
exit "$rc"
