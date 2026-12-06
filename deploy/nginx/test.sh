#!/usr/bin/env bash
# Thử cấu hình nginx "sau routing 1.5" (và bản hiện tại để so) trong Docker, không đụng server.
#   deploy/nginx/test.sh          # cấu hình MỚI (after/)
#   deploy/nginx/test.sh before   # cấu hình HIỆN TẠI (before/ + bảng giả thay phần live.py sinh)
#   deploy/nginx/test.sh limit    # cấu hình MỚI + dự phòng tải after/optional/elc-limit.conf
# Cần: docker, curl. Image nginx:1.24 (cùng 1.24.0 với server Ubuntu; đổi bằng NGINX_IMAGE=...).
# Dựng nginx với cấu hình thật + Next giả ở localhost:3000 (test/test.d/fixtures.conf), chứng chỉ tự ký tạo lúc chạy.
# Cổng máy dev: HTTP_PORT (18080), HTTPS_PORT (18443). Thoát 0 khi mọi dòng đạt.
set -u
MODE=${1:-after}
IMAGE=${NGINX_IMAGE:-nginx:1.24}
HTTP_PORT=${HTTP_PORT:-18080}
HTTPS_PORT=${HTTPS_PORT:-18443}
HERE=$(cd "$(dirname "$0")" && pwd)
NAME=elc-nginx-test-$$
WORK=$(mktemp -d)
D=dienmayelc.com.vn
# $WORK/le có file của root (tạo trong container): xoá bằng container rồi mới rm thường.
trap 'docker rm -f "$NAME" >/dev/null 2>&1; docker run --rm -v "$WORK:/w" "$IMAGE" sh -c "rm -rf /w/*" >/dev/null 2>&1; rm -rf "$WORK"' EXIT

case $MODE in
after) CONF=("$HERE/after/conf.d/elc-normalize.conf"); SITE=$HERE/after/sites-enabled/$D ;;
limit) CONF=("$HERE/after/conf.d/elc-normalize.conf" "$HERE/after/optional/elc-limit.conf"); SITE=$HERE/after/sites-enabled/$D ;;
before) CONF=("$HERE/elc-normalize.conf" "$HERE/test/before-generated.conf"); SITE=$HERE/before/$D ;;
*) echo "dùng: test.sh [after|before|limit]" >&2; exit 2 ;;
esac

mkdir -p "$WORK/conf.d" "$WORK/sites-enabled" "$WORK/le/live/$D"
cp "${CONF[@]}" "$WORK/conf.d/"
cp "$SITE" "$WORK/sites-enabled/$D"
echo 'ssl_session_timeout 1d;' > "$WORK/le/options-ssl-nginx.conf"
docker run --rm -v "$WORK/le:/le" "$IMAGE" sh -c "
  openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=$D \
    -addext subjectAltName=DNS:$D,DNS:www.$D -keyout /le/live/$D/privkey.pem -out /le/live/$D/fullchain.pem 2>/dev/null &&
  openssl dhparam -dsaparam -out /le/ssl-dhparams.pem 2048 2>/dev/null" || { echo "không tạo được chứng chỉ thử"; exit 2; }

docker run -d --name "$NAME" -p "127.0.0.1:$HTTP_PORT:80" -p "127.0.0.1:$HTTPS_PORT:443" \
  -v "$HERE/test/nginx.conf:/etc/nginx/nginx.conf:ro" -v "$HERE/test/test.d:/etc/nginx/test.d:ro" \
  -v "$WORK/conf.d:/etc/nginx/conf.d:ro" -v "$WORK/sites-enabled:/etc/nginx/sites-enabled:ro" \
  -v "$WORK/le:/etc/letsencrypt:ro" "$IMAGE" >/dev/null || exit 2

PASS=0; FAIL=0
ok()  { PASS=$((PASS+1)); printf '  ok    %s\n' "$1"; }
bad() { FAIL=$((FAIL+1)); printf '  LỆCH  %s\n        muốn: %s\n        được: %s\n' "$1" "$2" "$3"; }
# ck <tên> <muốn> <được>
ck() { if [ "$2" = "$3" ]; then ok "$1"; else bad "$1" "$2" "$3"; fi; }

docker exec "$NAME" nginx -v 2>&1 | sed 's/^/  /'
if docker exec "$NAME" nginx -t >"$WORK/t.log" 2>&1; then ok "nginx -t qua"; else bad "nginx -t" "successful" "$(cat "$WORK/t.log")"; exit 1; fi
for _ in $(seq 30); do curl -s -o /dev/null "http://127.0.0.1:$HTTP_PORT/" -H 'Host: x' 2>/dev/null; [ $? != 7 ] && break; sleep 0.3; done

R=(--resolve "$D:$HTTPS_PORT:127.0.0.1" --resolve "www.$D:$HTTPS_PORT:127.0.0.1" --resolve "$D:$HTTP_PORT:127.0.0.1" --resolve "www.$D:$HTTP_PORT:127.0.0.1")
# req <curl args...>: đặt CODE (000 = không có trả lời), LOC, BODY, XIT
req() {
  CODE=$(curl -sk --max-time 30 --path-as-is "${R[@]}" -D "$WORK/h" -o "$WORK/b" -w '%{http_code}' "$@"); XIT=$?
  LOC=$(grep -i '^location:' "$WORK/h" 2>/dev/null | head -1 | cut -d' ' -f2- | tr -d '\r'); BODY=$(cat "$WORK/b" 2>/dev/null)
}
hdr() { grep -i "^$1:" "$WORK/h" | head -1 | cut -d' ' -f2- | tr -d '\r'; }
S=https://$D:$HTTPS_PORT; W=https://www.$D:$HTTPS_PORT; P=http://$D:$HTTP_PORT; PW=http://www.$D:$HTTP_PORT
A=https://$D

if [ "$MODE" = limit ]; then
  echo "== dự phòng tải: limit_req theo IP, /_next/ /images/ /logo/ /brands/ /fonts/ miễn"
  req "$S/x"; ck "một request thường qua" "200" "$CODE"
  burst() { seq 80 | xargs -P 20 -I{} curl -sk -o /dev/null -w '%{http_code}\n' "${R[@]}" "$S$1{}" | sort | uniq -c | tr -s ' ' | tr '\n' ';'; }
  r=$(burst /p); case $r in *" 429"*) ok "80 request dồn dập: có 429 ($r)" ;; *) bad "80 request dồn dập" "có 429" "$r" ;; esac
  sleep 4
  for pre in /_next/static/a /images/a /logo/a /brands/a /fonts/a; do
    r=$(burst $pre); case $r in *" 429"*) bad "$pre không bị đếm" "không có 429" "$r" ;; *) ok "80 request dồn dập vào $pre: không 429 ($r)" ;; esac
    sleep 4
  done
  req -H 'CF-Connecting-IP: 203.0.113.50' "$S/x"; ck "IP khác (qua realip) không bị chung hạn mức" "200" "$CODE"
  [ "$FAIL" = 0 ] && echo "TẤT CẢ ĐẠT ($PASS)" || { echo "$FAIL LỆCH / $((PASS+FAIL))"; exit 1; }
  exit 0
fi
if [ "$MODE" = before ]; then
  echo "== cấu hình hiện tại (chỉ để so)"
  req "$S/khong-co-trang"; ck "đường lạ: 410 ở nginx" "410" "$CODE"
  req "$S/live"; ck "đường sống đi xuống Next" "200" "$CODE"
  req "$S/old?a=1"; ck "308 từ map redirects" "308 $A/new?a=1" "$CODE $LOC"
  req "$S/SAN-PHAM/x"; ck "chữ hoa: 410" "410" "$CODE"
  [ "$FAIL" = 0 ] && echo "TẤT CẢ ĐẠT ($PASS)" || { echo "$FAIL LỆCH / $((PASS+FAIL))"; exit 1; }
  exit 0
fi

echo "== không còn biến của live.py trong cấu hình mới"
n=$(grep -hE 'elc_(live|redir|upper|gone_md|wants_md|noslash)|\$elc_slash\b' "$HERE"/after/conf.d/* "$HERE/after/sites-enabled/$D" | grep -vc '^\s*#')
ck "0 dòng dùng \$elc_live/\$elc_redir/\$elc_upper/\$elc_gone_md/\$elc_slash cũ" "0" "$n"

echo "== / cuối: 443"
req "$S/x/";            ck "/x/ -> 301 /x" "301 $A/x" "$CODE $LOC"
req "$S/x/?a=1";        ck "/x/?a=1 -> 301 giữ query" "301 $A/x?a=1" "$CODE $LOC"
req "$S/x//";           ck "/x// -> 301 /x" "301 $A/x" "$CODE $LOC"
req "$S/x%3F/";         ck "/x%3F/ -> /x%3F (không thành ?)" "301 $A/x%3F" "$CODE $LOC"
req "$S/x%2F/?q=%3F";   ck "/x%2F/?q=%3F: %2F, %3F giữ nguyên" "301 $A/x%2F?q=%3F" "$CODE $LOC"
req "$S/x/?a=b/";       ck "'/' cuối của query không bị bỏ" "301 $A/x?a=b/" "$CODE $LOC"
req "$S/dich-vu/a-b/";  ck "đường lồng nhau" "301 $A/dich-vu/a-b" "$CODE $LOC"
req -I "$S/x/";         ck "HEAD /x/ -> 301" "301 $A/x" "$CODE $LOC"
req "$S/x?a=1/";        ck "/x?a=1/ (không có '/' cuối ở đường dẫn): đi xuống" "200" "$CODE"
req -X POST -d a=1 "$S/x/"; ck "POST /x/ không bị 301 (đi xuống Next)" "200 UPSTREAM POST /x/" "$CODE $(echo "$BODY" | cut -d' ' -f1-3)"
req -X PUT -d a=1 "$S/x/";  ck "PUT /x/ không bị 301" "200" "$CODE"
echo "== không áp cho gốc, /api/, /_next/"
req "$S/";              ck "/ gốc đi xuống" "200 UPSTREAM GET /" "$CODE $(echo "$BODY" | cut -d' ' -f1-3)"
req "$S/?a=1";          ck "/?a=1 đi xuống" "200" "$CODE"
req "$S//";             ck "// không bị 301 (Next lo)" "200" "$CODE"
req "$S/api/foo/";      ck "/api/foo/ đi xuống" "200" "$CODE"
req "$S/_next/static/a/"; ck "/_next/static/a/ đi xuống" "200" "$CODE"
req "$S/agent-md/gone/"; ck "/agent-md/gone/ đi xuống" "200" "$CODE"
echo "== www -> apex một bước"
req "$W/";              ck "www/ -> apex/" "301 $A/" "$CODE $LOC"
req "$W/x";             ck "www/x -> apex/x" "301 $A/x" "$CODE $LOC"
req "$W/x/?a=1";        ck "www/x/?a=1 -> apex/x?a=1" "301 $A/x?a=1" "$CODE $LOC"
req "$W/x%3F/";         ck "www/x%3F/ -> apex/x%3F" "301 $A/x%3F" "$CODE $LOC"
req "$W/x%3F";          ck "www/x%3F (không '/' cuối) giữ %3F" "301 $A/x%3F" "$CODE $LOC"
req "$W/x//y?a=1";      ck "www giữ // giữa đường dẫn" "301 $A/x//y?a=1" "$CODE $LOC"
req "$W/api/x/";        ck "www/api/x/ -> apex/api/x/ (không bỏ '/')" "301 $A/api/x/" "$CODE $LOC"
req -X POST -d a=1 "$W/x/"; ck "www POST /x/ -> 301 nhưng giữ '/'" "301 $A/x/" "$CODE $LOC"
echo "== cổng 80 -> https apex một bước"
req "$P/";              ck "http apex/ " "301 $A/" "$CODE $LOC"
req "$P/x/?a=1";        ck "http apex/x/?a=1" "301 $A/x?a=1" "$CODE $LOC"
req "$PW/x%3F/";        ck "http www/x%3F/" "301 $A/x%3F" "$CODE $LOC"
req -X POST -d a=1 "$P/x/"; ck "http POST /x/ giữ '/'" "301 $A/x/" "$CODE $LOC"
echo "== nginx không còn tự quyết 410/308"
req "$S/khong-co-trang-nay-xyz"; ck "đường lạ đi xuống Next, không 410" "200 UPSTREAM GET /khong-co-trang-nay-xyz" "$CODE $(echo "$BODY" | cut -d' ' -f1-3)"
req "$S/SAN-PHAM/Abc";  ck "chữ hoa đi xuống Next" "200" "$CODE"
req "$S/x.md";          ck ".md đi xuống Next" "200" "$CODE"
req -H 'Accept: text/markdown' "$S/khong-co-trang"; ck "Accept markdown: không rewrite sang /agent-md/gone" "UPSTREAM GET /khong-co-trang" "$(echo "$BODY" | cut -d' ' -f1-3)"
req "$S/wp-login.php";  ck "đường dò quét đi xuống Next" "200" "$CODE"
req "$S/gone-from-next"; ck "410 của Next qua nguyên vẹn" "410 no-store NEXT-410" "$CODE $(hdr cache-control) $BODY"
req "$S/moved-from-next"; ck "308 của Next qua nguyên vẹn" "308 https://dienmayelc.com.vn/dich public, max-age=300" "$CODE $LOC $(hdr cache-control)"
echo "== byte NUL trong đường dẫn: lõi nginx trả 400 (Next cũng trả 400, proxy.ts)"
req "$S/%00";           ck "/%00 -> 400" "400" "$CODE"
req "$S/a%00b";         ck "/a%00b -> 400" "400" "$CODE"
echo "== Host lạ"
req -H 'Host: evil.example' "http://127.0.0.1:$HTTP_PORT/"; ck "cổng 80, Host lạ: 444 (đóng không trả lời)" "000 52" "$CODE $XIT"
req --resolve "evil.example:$HTTPS_PORT:127.0.0.1" "https://evil.example:$HTTPS_PORT/"; ck "443, SNI lạ: từ chối bắt tay" "000" "$CODE"
req -H 'Host: evil.example' "$S/"; case $BODY in *UPSTREAM*) bad "443, SNI đúng nhưng Host lạ không tới Next" "không có UPSTREAM" "$BODY" ;; *) ok "443, SNI đúng nhưng Host lạ không tới Next (mã $CODE)" ;; esac
echo "== real_ip, kích thước, không buffer"
req -H 'CF-Connecting-IP: 203.0.113.9' "$S/"; case $BODY in *"xff=203.0.113.9"*) ok "CF-Connecting-IP thành \$remote_addr từ peer tin cậy" ;; *) bad "real_ip" "xff=203.0.113.9" "$BODY" ;; esac
head -c 16000000 /dev/zero > "$WORK/f16"; head -c 18500000 /dev/zero > "$WORK/f18"; head -c 11000000 /dev/zero > "$WORK/f11"; head -c 9000000 /dev/zero > "$WORK/f9"
up() { req -X POST -H 'Content-Type: application/octet-stream' --data-binary "@$2" "$S$1"; }
up /api/inquiries/files "$WORK/f16"; ck "upload 16 MB lên /api/inquiries/files: qua (17m)" "200" "$CODE"
up /api/inquiries/files "$WORK/f18"; ck "upload 18,5 MB: 413 (quá 17m)" "413" "$CODE"
up /x "$WORK/f11"; ck "11 MB lên đường khác: 413 (10m)" "413" "$CODE"
up /x "$WORK/f9";  ck "9 MB lên đường khác: qua" "200" "$CODE"
body_file() { docker exec "$NAME" sh -c "grep -c \"^$1 POST body_file=/\" /var/log/nginx/body.log"; }
ck "đường thường: nginx đệm body ra đĩa (đối chứng, $(body_file /x) lần)" "1" "$(body_file /x | sed 's/^[1-9][0-9]*$/1/')"
ck "/api/inquiries/files: không đệm body ra đĩa" "0" "$(body_file /api/inquiries/files)"
docker exec "$NAME" nginx -T 2>/dev/null | awk '/location = \/api\/inquiries\/files/,/^    }/' | grep -q 'proxy_request_buffering off' && ok "cấu hình: proxy_request_buffering off + proxy_buffering off" || bad "cấu hình upload" "proxy_request_buffering off" "thiếu"

echo
if [ "$FAIL" = 0 ]; then echo "TẤT CẢ ĐẠT ($PASS dòng, $IMAGE)"; else echo "$FAIL LỆCH / $((PASS+FAIL)) dòng"; docker logs "$NAME" 2>&1 | tail -5; exit 1; fi
