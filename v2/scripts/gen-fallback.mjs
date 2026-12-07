// Sinh khối dự phòng cho trình duyệt không có color-mix()/oklch() (Chrome < 111, Safari < 16.2): giá trị màu CỐ ĐỊNH tính từ màu thật.
// Dùng: node scripts/gen-fallback.mjs <url>          in khối ra màn hình
//       node scripts/gen-fallback.mjs <url> --write   ghi vào app/globals.css giữa hai dấu FALLBACK:BEGIN/END
//       node scripts/gen-fallback.mjs <url> --check   CI: thoát 1 nếu khối trong file lệch với màu thật hiện tại
import puppeteer from "puppeteer-core"
import { readFileSync, writeFileSync } from "node:fs"
import { CHROME, launchArgs, profile, warm } from "./browser.mjs"
import { TOKENS } from "./fallback-tokens.mjs"

const url = process.argv[2], mode = process.argv[3]
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile("fb-profile"), args: launchArgs })
await warm(b, url)
const p = await b.newPage(); await p.goto(url, { waitUntil: "networkidle0" })

// Đọc màu của từng token TRONG một phạm vi (html, hoặc một khối .inverse), chuẩn hóa về #rrggbb / rgba().
const snapshot = (scope) => p.evaluate((T, scope) => {
  const cx = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); cx.canvas.width = cx.canvas.height = 1
  const host = scope === "inverse" ? Object.assign(document.createElement("div"), { className: "inverse" }) : document.documentElement
  if (scope === "inverse") document.body.appendChild(host)
  const read = (v) => { const el = document.createElement("i"); el.style.color = v; host.appendChild(el); const col = getComputedStyle(el).color; el.remove()
    let m = col.match(/^color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)$/), r, g, bl, a
    if (m) { r = +m[1] * 255; g = +m[2] * 255; bl = +m[3] * 255; a = m[4] === undefined ? 1 : +m[4] }
    else if ((m = col.match(/^rgba?\(([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)(?:[,/ ]+([\d.]+))?\)$/))) { r = +m[1]; g = +m[2]; bl = +m[3]; a = m[4] === undefined ? 1 : +m[4] }
    else { cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = col; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; r = d[0]; g = d[1]; bl = d[2]; a = d[3] / 255 }
    return { r: Math.round(r), g: Math.round(g), b: Math.round(bl), a: +a.toFixed(2) } }
  const css = ({ r, g, b, a }) => a >= 0.995 ? "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("") : `rgba(${r}, ${g}, ${b}, ${a})`
  const out = { tokens: {}, ink: read("var(--ink)") }; for (const t of T) out.tokens[t] = css(read(`var(--${t})`))
  if (scope === "inverse") host.remove(); return out }, TOKENS, scope)

const snaps = {}
for (const m of ["light", "dark"]) {
  await p.evaluate((m) => document.documentElement.classList.toggle("dark", m === "dark"), m); await new Promise((r) => setTimeout(r, 200))
  snaps[m] = { root: await snapshot("root"), inverse: await snapshot("inverse") }
}
await b.close()

const decl = (s) => TOKENS.map((t) => `--${t}: ${s.tokens[t]};`).join(" ")
// Bóng nổi KHÔNG cần dự phòng: dùng rgb(0 0 0 / var(--shadow-*)), không có color-mix (ADR-0008, nền tối dùng đen đậm hơn).
const block = `/* FALLBACK:BEGIN (sinh bằng scripts/gen-fallback.mjs, đừng sửa tay) */
@supports not (color: color-mix(in srgb, red 50%, blue)) {
  :root { ${decl(snaps.light.root)} }
  .dark { ${decl(snaps.dark.root)} }
  .inverse { ${decl(snaps.light.inverse)} }
  .dark .inverse { ${decl(snaps.dark.inverse)} }
}
/* FALLBACK:END */`

if (mode === "--write") {
  let g = readFileSync("app/globals.css", "utf8"); g = /FALLBACK:BEGIN/.test(g) ? g.replace(/\/\* FALLBACK:BEGIN[\s\S]*?FALLBACK:END \*\//, block) : g + "\n" + block + "\n"
  writeFileSync("app/globals.css", g); console.log("đã ghi khối dự phòng:", TOKENS.length, "token × (sáng, tối, đảo màu sáng, đảo màu tối)")
} else if (mode === "--check") {
  // Quét: token dẫn xuất nào trong globals dùng color-mix()/oklch() mà không có trong TOKENS thì trình duyệt cũ sẽ mất màu (không ai nhớ thêm tay).
  const css = readFileSync("app/globals.css", "utf8"), dv = css.match(/:root, \.dark, \.inverse \{([\s\S]*?)\n\}/)?.[1] || ""
  const missing = [...dv.matchAll(/^\s*--([a-z0-9-]+)\s*:([^;]*(?:;[^\n]*)?)$/gm)].filter((m) => /color-mix\(|oklch\(/.test(m[2])).map((m) => m[1]).filter((n) => !TOKENS.includes(n))
  if (!dv || missing.length) { console.log(!dv ? "check-fallback: không tìm thấy khối dẫn xuất ':root, .dark, .inverse' trong globals.css" : `check-fallback: token dùng color-mix()/oklch() nhưng THIẾU trong scripts/fallback-tokens.mjs: ${missing.join(", ")}`); process.exit(1) }
  const cur = readFileSync("app/globals.css", "utf8").match(/\/\* FALLBACK:BEGIN[\s\S]*?FALLBACK:END \*\//)?.[0]
  // Mỗi màu thành mảng [r, g, b] hoặc [r, g, b, a]. Dung sai: kênh màu ±2 (làm tròn giữa các lần chạy lệch 1 bậc), alpha ±0,01 (KHÔNG dùng chung ±2: alpha 0,14 → 0,9 phải bị bắt).
  const cols = (t) => ((t || "").match(/#[0-9a-fA-F]{6}\b|rgba\([^)]*\)/g) || []).map((x) => x.startsWith("#") ? [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)) : x.match(/[\d.]+/g).map(Number))
  const A = cols(cur), C = cols(block)
  const same = A.length > 0 && A.length === C.length && A.every((m, i) => m.length === C[i].length && m.every((v, j) => Math.abs(v - C[i][j]) <= (j === 3 ? 0.01 : 2)))
  console.log(same ? "check-fallback: khớp (màu ±2, alpha ±0,01)" : "check-fallback: khối dự phòng LỆCH với màu thật (token đã đổi mà chưa chạy --write)"); process.exit(same ? 0 : 1)
} else console.log(block)
