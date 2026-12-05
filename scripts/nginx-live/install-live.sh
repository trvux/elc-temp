#!/usr/bin/env bash
# Chạy trên VPS (deploy.yml): thay live.py bằng bản mới rồi chạy thử một lần.
# Chạy lỗi thì trả bản cũ về. Dùng: install-live.sh <file-mới>
set -euo pipefail
new=$1
cur=${LIVE_DIR:-/opt/elc/nginx-live}/live.py

changed=0
if ! cmp -s "$new" "$cur"; then
  cp -p "$cur" "$cur.prev"
  install -m 0755 "$new" "$cur"
  changed=1
fi
rm -f "$new"

rc=0
systemctl start elc-nginx-live.service || rc=$?
journalctl -u elc-nginx-live -n 10 --no-pager || true
if [ "$rc" != 0 ] && [ "$changed" = 1 ]; then
  cp -p "$cur.prev" "$cur"
  echo "live.py mới chạy lỗi, đã trả bản cũ" >&2
fi
exit "$rc"
