// Chốt chặn cho `shadcn add` và sửa tay: mọi file trong components/ui phải khớp ui.lock.json.
// Đổi một file => CI đỏ cho tới khi cập nhật ui.lock.json (kèm lý do) => reviewer thấy diff và hỏi ADR.
import { createHash } from "node:crypto"
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs"
const dir = "components/ui", lockPath = "ui.lock.json"
const sha = (f) => createHash("sha256").update(readFileSync(`${dir}/${f}`)).digest("hex").slice(0, 16)
const now = Object.fromEntries(readdirSync(dir).filter((f) => f.endsWith(".tsx")).sort().map((f) => [f, sha(f)]))
if (process.argv.includes("--update")) {
  const old = existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, "utf8")) : { files: {} }
  const files = Object.fromEntries(Object.entries(now).map(([f, h]) => [f, { hash: h, customized: old.files?.[f]?.customized ?? "" }]))
  // Chốt chặn không được lách bằng --update: file đã có trong khóa, đổi nội dung mà chưa có lý do (customized) thì từ chối.
  const undeclared = Object.keys(now).filter((f) => old.files?.[f] && old.files[f].hash !== now[f] && !old.files[f].customized)
  if (undeclared.length) { console.log("TỪ CHỐI --update: file shadcn đổi nội dung mà chưa ghi lý do vào `customized` trong ui.lock.json:\n  - " + undeclared.join("\n  - ")); process.exit(1) }
  writeFileSync(lockPath, JSON.stringify({ files }, null, 2) + "\n"); console.log("đã ghi", lockPath); process.exit(0)
}
const lock = JSON.parse(readFileSync(lockPath, "utf8")).files; let bad = 0
for (const f of new Set([...Object.keys(now), ...Object.keys(lock)])) {
  if (!lock[f]) { bad++; console.log(`+ ${f}: file MỚI chưa có trong ui.lock.json`) }
  else if (!now[f]) { bad++; console.log(`- ${f}: file bị XOÁ`) }
  else if (lock[f].hash !== now[f]) { bad++; console.log(`~ ${f}: nội dung ĐÃ ĐỔI so với ui.lock.json${lock[f].customized ? ` (đã tùy biến: ${lock[f].customized})` : " (file này chưa từng được tùy biến)"}`) }
}
console.log(bad ? `\n${bad} file lệch. Xem diff, ghi lý do vào ui.lock.json (customized), cập nhật ADR, rồi chạy --update.` : "check-ui-drift: khớp")
process.exit(bad ? 1 : 0)
