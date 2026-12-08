#!/usr/bin/env bash
# Tài khoản thử theo vai trò, CHỈ cho DB local (container docker `elc-postgres`).
# Không gửi email: mã đăng nhập được ghi thẳng vào bảng verification_tokens.
#
#   scripts/dev/test-accounts.sh seed            # tạo/cập nhật 4 tài khoản (một lần)
#   scripts/dev/test-accounts.sh code nhanvien   # in mã 6 số, dùng ở /login (hạn 15 phút)
#   scripts/dev/test-accounts.sh remove          # xoá 4 tài khoản và phiên của chúng
#
# Vai trò (khớp elc-go internal/auth/domain/permission.go):
#   nhanvien@elc.test  user         content:write (thêm, sửa, gửi duyệt)
#   quantri@elc.test   admin        + duyệt/ngừng bán (content:publish), xoá, người dùng, cài đặt
#   chu@elc.test       super_admin  mọi quyền
#   khach@elc.test     member       khách đăng nhập, không vào được admin
set -euo pipefail

CONTAINER=${ELC_PG_CONTAINER:-elc-postgres}
PSQL=(docker exec -i "$CONTAINER" psql -U elc -d elc -v ON_ERROR_STOP=1 -Atq)

ACCOUNTS=(
  "nhanvien|user|Nhân viên thử"
  "quantri|admin|Quản trị thử"
  "chu|super_admin|Chủ thử"
  "khach|member|Khách thử"
)

case "${1:-}" in
  seed)
    for a in "${ACCOUNTS[@]}"; do
      IFS='|' read -r key role name <<<"$a"
      "${PSQL[@]}" <<SQL
insert into users (email, password_hash, role, name, username)
values ('$key@elc.test', '', '$role', '$name', '$key-test')
on conflict (email) do update set role = excluded.role, name = excluded.name, status = 'active';
SQL
      echo "$key@elc.test  $role"
    done
    ;;
  code)
    key=${2:?"tên tài khoản: nhanvien | quantri | chu | khach"}
    code=$(printf '%06d' $((RANDOM * 32768 % 1000000 + RANDOM % 1000)))
    code=${code: -6}
    "${PSQL[@]}" <<SQL
insert into verification_tokens (purpose, token_hash, email, code, expires_at)
values ('magic_link', md5(random()::text || clock_timestamp()::text), '$key@elc.test', '$code', now() + interval '15 minutes');
SQL
    echo "$key@elc.test  mã: $code"
    ;;
  remove)
    "${PSQL[@]}" <<SQL
delete from sessions where user_id in (select id from users where email like '%@elc.test');
delete from verification_tokens where email like '%@elc.test';
delete from users where email like '%@elc.test';
SQL
    echo "đã xoá tài khoản @elc.test"
    ;;
  *)
    sed -n '2,13p' "$0"
    exit 1
    ;;
esac
