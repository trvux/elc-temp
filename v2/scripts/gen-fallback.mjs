// Sinh khối dự phòng cho trình duyệt không có color-mix()/oklch() (Chrome < 111, Safari < 16.2).
// Dùng: node scripts/gen-fallback.mjs <url>        in khối ra màn hình
//       node scripts/gen-fallback.mjs <url> --write ghi vào app/globals.css giữa hai dấu FALLBACK:BEGIN/END
//       node scripts/gen-fallback.mjs <url> --check CI: báo lỗi nếu khối trong file lệch với màu thật hiện tại
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, warm } from "./browser.mjs"
import { readFileSync, writeFileSync } from "node:fs"
const url = process.argv[2], mode = process.argv[3]
const TOKENS = ["card", "secondary", "secondary-foreground", "muted", "accent", "border", "input", "chart-2", "chart-3", "chart-4", "chart-5", "destructive", "status-ok", "status-warn", "status-bad", "focus-wash", "link-line"]
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile("fb-profile"), args: launchArgs })
await warm(b, url)
const p = await b.newPage(); await p.goto(url, { waitUntil: "networkidle0" })
const out = {}
for (const m of ["light", "dark"]) {
  await p.evaluate((m) => document.documentElement.classList.toggle("dark", m === "dark"), m); await new Promise((r) => setTimeout(r, 200))
  out[m] = await p.evaluate((T) => {
    const cx = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); cx.canvas.width = cx.canvas.height = 1
    const res = {}; for (const t of T) { const v = getComputedStyle(document.documentElement).getPropertyValue("--" + t).trim(); const el = document.createElement("i"); el.style.color = "var(--" + t + ")"; document.body.appendChild(el); const col = getComputedStyle(el).color; el.remove()
      const hex = (r, g, b) => "#" + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")
      let m = col.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/), r, g, bl, a
      if (m) { r = +m[1] * 255; g = +m[2] * 255; bl = +m[3] * 255; a = m[4] === undefined ? 1 : +m[4] }
      else if ((m = col.match(/^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?\)$/))) { r = +m[1]; g = +m[2]; bl = +m[3]; a = m[4] === undefined ? 1 : +m[4] }
      else { cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = col; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; r = d[0]; g = d[1]; bl = d[2]; a = d[3] / 255 }
      res[t] = a >= 0.995 ? hex(r, g, bl) : `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(bl)}, ${+a.toFixed(2)})` }
    let inv = document.querySelector(".inverse"), made = false; if (!inv) { inv = document.createElement("div"); inv.className = "inverse"; document.body.appendChild(inv); made = true }  /* trang không có khối đảo màu thì dựng một khối mẫu */
    res.__inv = {}
    if (inv) for (const t of ["muted-foreground", "border"]) { const el = document.createElement("i"); el.style.color = "var(--" + t + ")"; inv.appendChild(el); const col = getComputedStyle(el).color; el.remove(); cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = col; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; const a = d[3] / 255; res.__inv[t] = a >= 0.995 ? "#" + [d[0], d[1], d[2]].map((x) => x.toString(16).padStart(2, "0")).join("") : `rgba(${d[0]}, ${d[1]}, ${d[2]}, ${+a.toFixed(2)})` }
    if (made) inv.remove()
    return res }, TOKENS)
}
await b.close()
const decl = (o) => TOKENS.map((t) => `--${t}: ${o[t]};`).join(" ")
const invDecl = (o) => o.__inv && o.__inv["muted-foreground"] ? `--muted-foreground: ${o.__inv["muted-foreground"]}; --border: ${o.__inv.border};` : ""
const block = `/* FALLBACK:BEGIN (sinh bằng scripts/gen-fallback.mjs, đừng sửa tay) */\n@supports not (color: color-mix(in srgb, red 50%, blue)) {\n  :root { ${decl(out.light)} }\n  .dark { ${decl(out.dark)} }\n  .inverse { ${invDecl(out.light)} }\n  .dark .inverse { ${invDecl(out.dark)} }\n}\n/* FALLBACK:END */`
if (mode === "--write") { let g = readFileSync("app/globals.css", "utf8"); g = /FALLBACK:BEGIN/.test(g) ? g.replace(/\/\* FALLBACK:BEGIN[\s\S]*?FALLBACK:END \*\//, block) : g + "\n" + block + "\n"; writeFileSync("app/globals.css", g); console.log("đã ghi khối dự phòng:", TOKENS.length, "token × 2 chế độ") }
else if (mode === "--check") { const cur = readFileSync("app/globals.css", "utf8").match(/\/\* FALLBACK:BEGIN[\s\S]*?FALLBACK:END \*\//)?.[0]; const cols = (t) => ((t || "").match(/#[0-9a-fA-F]{6}\b|rgba\([^)]*\)/g) || []).map((x) => x.startsWith("#") ? [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)) : x.match(/[\d.]+/g).map(Number))  // mỗi màu là một mảng số; dung sai ±2 vì làm tròn giữa các lần chạy lệch 1 bậc
      const A = cols(cur), C = cols(block); if (A.length && A.length === C.length && A.every((m, i) => m.length === C[i].length && m.every((v, j) => Math.abs(v - C[i][j]) <= 2))) { console.log("check-fallback: khớp (dung sai ±2)"); process.exit(0) }
      console.log("check-fallback: khối dự phòng LỆCH với màu thật (token đã đổi mà chưa chạy --write)"); process.exit(1) }
else console.log(block)
