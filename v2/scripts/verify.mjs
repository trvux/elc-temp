// Một lệnh chạy mọi chốt chặn: `bun run verify` (chưa có bản build thì tự `next build`). Dùng chung cho máy dev và CI.
// Khởi động bản build ở cổng riêng (phải còn trống), chạy lần lượt các bộ kiểm, tắt máy chủ, thoát 1 nếu có bất kỳ bộ nào đỏ.
import { spawn, spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { createServer } from "node:net"

const PORT = Number(process.env.VERIFY_PORT || 3299), BASE = `http://localhost:${PORT}`, SP = "/mau/san-pham/", HEAVY = SP + "may-lanh-am-tran-cassette-daikin-fcnq18mv1-2hp-loai-khong-inverter", PAGES = ["/", "/mau", "/mau/du-lieu", "/mau/trang-thai", "/mau/lop-noi", "/mau/san-pham", HEAVY, SP + "may-cap-khi-tuoi-thu-hoi-nhiet-khu-nom-q6-menred", SP + "ong-cap-gio-tuoi-chuyen-dung-hpde-2-lop-khang-khuan-khang-nam-menred"], REAL_PAGES = ["/"]
const STEP_TIMEOUT = 5 * 60 * 1000
// Chưa có bản build thì build trước (trước đây máy chủ tắt với "Could not find a production build"). Muốn đo bản mới sau khi sửa: `bun run build` rồi verify.
if (!existsSync(".next/BUILD_ID")) { console.log("chưa có bản build: chạy next build"); const b = spawnSync("node_modules/.bin/next", ["build"], { stdio: "inherit" }); if (b.status !== 0) process.exit(b.status ?? 1) }

// Cổng phải trống: một máy chủ cũ còn sống (build cũ) sẽ trả lời thay, và các bộ đo chạy trên đúng thứ không phải bản vừa build.
await new Promise((resolve, reject) => { const t = createServer(); t.once("error", () => reject(new Error(`cổng ${PORT} đang bị chiếm (máy chủ cũ?): tắt nó rồi chạy lại, hoặc đặt VERIFY_PORT`))); t.once("listening", () => t.close(resolve)); t.listen(PORT) })

const server = spawn("node_modules/.bin/next", ["start", "-p", String(PORT)], { stdio: ["ignore", "pipe", "pipe"], detached: false })
let log = "", exited = null; server.stdout.on("data", (d) => (log += d)); server.stderr.on("data", (d) => (log += d)); server.on("exit", (c, s) => (exited = { c, s }))
const stop = () => { if (!exited) server.kill("SIGTERM") }
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { stop(); process.exit(130) })
process.on("exit", stop)

// Máy chủ phải lên VÀ trả 200 cho mọi trang sẽ đo (404/500 của Next cũng là HTML, các bộ đo sẽ đo nhầm).
for (let i = 0; ; i++) {
  if (exited) throw new Error(`máy chủ tự tắt (mã ${exited.c}/${exited.s}):\n${log}`)
  if (i > 80) throw new Error("máy chủ không lên sau 40 giây:\n" + log)
  try { const rs = await Promise.all(PAGES.map((p) => fetch(BASE + p))); if (rs.every((r) => r.status === 200)) break; if (rs.some((r) => r.status >= 400 && i > 10)) throw new Error("trang trả " + rs.map((r) => r.status).join(",")) } catch (e) { if (/trang trả/.test(String(e))) throw e }
  await new Promise((r) => setTimeout(r, 500))
}

// Trang 404 thật của app (patterns/status-page.tsx) cũng phải sạch: phải trả đúng 404 và qua bộ đo như trang thường.
const NF = "/khong-co-trang-nay"
const ERR_PAGES = ["/mau/loi/403", "/mau/loi/session", "/mau/loi/503", "/mau/loi/429", "/mau/loi/expired", "/mau/loi/offline"]
{ const r = await fetch(BASE + NF); if (r.status !== 404) { stop(); throw new Error(`${NF} phải trả 404, nhận ${r.status}`) } }
const allSteps = [
  ["audit trang 404 (ngữ nghĩa, kích thước)", "scripts/audit.mjs", [BASE, NF]],
  ["tương phản trang 404", "scripts/contrast-stage.mjs", [BASE + NF]],
  ["audit các trang lỗi (403, hết phiên, 503, 429, hết hạn, mất mạng)", "scripts/audit.mjs", [BASE, ...ERR_PAGES]],
  ...ERR_PAGES.map((p) => [`tương phản ${p}`, "scripts/contrast-stage.mjs", [BASE + p]]),
  ["audit (ngữ nghĩa, kích thước, overflow)", "scripts/audit.mjs", [BASE, ...PAGES]],
  ["audit-ux (CLS, bàn phím, giảm chuyển động, phóng chữ)", "scripts/audit-ux.mjs", [BASE, ...PAGES]],
  ...PAGES.map((p) => [`tương phản ${p}`, "scripts/contrast-stage.mjs", [BASE + p]]),
  ["môi trường người dùng (tương phản cao, in, ngang, bàn phím ảo, khoảng cách chữ, INP)", "scripts/audit-env.mjs", [BASE, ...PAGES.filter((p) => !p.startsWith(SP) || p === HEAVY)]],
  ["toàn vẹn bố cục (khối tràn, lệch, cuộn lồng, kéo cả trang)", "scripts/audit-layout.mjs", [BASE, ...PAGES, ...ERR_PAGES]],
  ["hộp thoại và lớp nổi (bẫy focus, tầng z, Esc)", "scripts/audit-dialog.mjs", [BASE, "/mau/lop-noi", "--require-menu"]],
  ["menu điện thoại toàn màn hình (bẫy focus, Esc, trả focus)", "scripts/audit-dialog.mjs", [BASE, HEAVY, "/mau/khung", "--mobile"]],
  ["nhìn được (thanh header có đường chân, menu điện thoại toàn màn hình, bảng menu lớn)", "scripts/audit-visual.mjs", [BASE, "/mau/khung", "/mau/khung?hero=1"]],
  ["thông báo mất mạng (gắn ở layout)", "scripts/audit-offline.mjs", [BASE, "/"]],
  ["dấu chồng tiếng Việt", "scripts/check-diacritics.mjs", [BASE + "/mau"]],
  // Ba hàng rào chỉ ép buộc ở TRANG THẬT. /mau là thư viện cố ý có chấm đỏ/xanh/vàng nên chỉ báo cáo.
  ["cân bằng màu (ba hàng rào), trang thật", "scripts/check-balance.mjs", [BASE, ...REAL_PAGES, "--enforce"]],
  ["cân bằng màu, thư viện /mau (chỉ báo cáo)", "scripts/check-balance.mjs", [BASE, "/mau"]],
  ["bảng màu dự phòng khớp token", "scripts/gen-fallback.mjs", [BASE + "/", "--check"]],
]
// Chia phần chạy song song trên CI: VERIFY_SHARD=1/3 chạy bước thứ 0, 3, 6...; không đặt thì chạy hết.
const [si, sn] = (process.env.VERIFY_SHARD || "1/1").split("/").map(Number)
const steps = allSteps.filter((_, k) => k % sn === si - 1)
const failed = []
for (const [name, script, args] of steps) {
  console.log(`\n=== ${name}`)
  await new Promise((r) => setImmediate(r)) /* spawnSync chặn vòng lặp sự kiện: nhường một nhịp để sự kiện exit của máy chủ được xử lý */
  if (exited) { failed.push(name + " (máy chủ đã tắt trước bước này)"); console.log(`máy chủ next đã tắt (mã ${exited.c}/${exited.s}) trước bước này; log gần nhất:\n${log.slice(-600)}`); continue }
  const r = spawnSync("node", [script, ...args], { stdio: "inherit", timeout: STEP_TIMEOUT })
  if (r.status !== 0) { failed.push(name + (r.error ? ` (${r.error.code || r.error.message})` : r.signal ? ` (signal ${r.signal})` : "")) }
}
stop()
console.log(failed.length ? `\nĐỎ: ${failed.length}/${steps.length}\n - ${failed.join("\n - ")}` : `\nverify: ${steps.length}/${steps.length} xanh`)
process.exit(failed.length ? 1 : 0)
