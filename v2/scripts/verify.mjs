// Một lệnh chạy mọi chốt chặn: `bun run verify` (cần đã `bun run build`). Dùng chung cho máy dev và CI.
// Khởi động bản build ở cổng riêng, chạy lần lượt các bộ kiểm, tắt máy chủ, thoát 1 nếu có bất kỳ bộ nào đỏ.
import { spawn, spawnSync } from "node:child_process"

const PORT = process.env.VERIFY_PORT || "3299", BASE = `http://localhost:${PORT}`, PAGES = ["/", "/mau"], REAL_PAGES = ["/"]
const server = spawn("node_modules/.bin/next", ["start", "-p", PORT], { stdio: ["ignore", "pipe", "pipe"] })
let log = ""; server.stdout.on("data", (d) => (log += d)); server.stderr.on("data", (d) => (log += d))
const stop = () => server.kill("SIGTERM")
process.on("exit", stop)
const ready = async () => { for (let i = 0; i < 60; i++) { if (/EADDRINUSE/.test(log)) throw new Error(`cổng ${PORT} đang bị chiếm (máy chủ cũ?): tắt nó rồi chạy lại`); try { const r = await fetch(BASE + "/mau"); if (r.ok) return } catch {} await new Promise((r) => setTimeout(r, 500)) } throw new Error("máy chủ không lên:\n" + log) }
await ready()

const steps = [
  ["audit (ngữ nghĩa, kích thước, overflow)", "scripts/audit.mjs", [BASE, ...PAGES]],
  ["audit-ux (CLS, bàn phím, giảm chuyển động, phóng chữ)", "scripts/audit-ux.mjs", [BASE, ...PAGES]],
  ...PAGES.map((p) => [`tương phản ${p}`, "scripts/contrast-stage.mjs", [BASE + p]]),
  ["dấu chồng tiếng Việt", "scripts/check-diacritics.mjs", [BASE + "/mau"]],
  // Ba hàng rào chỉ ép buộc ở TRANG THẬT. /mau là thư viện cố ý có chấm đỏ/xanh/vàng nên chỉ báo cáo.
  ["cân bằng màu (ba hàng rào), trang thật", "scripts/check-balance.mjs", [BASE, ...REAL_PAGES, "--enforce"]],
  ["cân bằng màu, thư viện /mau (chỉ báo cáo)", "scripts/check-balance.mjs", [BASE, "/mau"]],
  ["bảng màu dự phòng khớp token", "scripts/gen-fallback.mjs", [BASE + "/", "--check"]],
]
let failed = []
for (const [name, script, args] of steps) {
  console.log(`\n=== ${name}`); const r = spawnSync("node", [script, ...args], { stdio: "inherit" })
  if (r.status !== 0) failed.push(name)
}
stop()
console.log(failed.length ? `\nĐỎ: ${failed.length}/${steps.length}\n - ${failed.join("\n - ")}` : `\nverify: ${steps.length}/${steps.length} xanh`)
process.exit(failed.length ? 1 : 0)
