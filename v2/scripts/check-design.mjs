// Lint thiết kế ELC (chạy trong CI). Cấm: giá trị tùy ý, màu viết thẳng, bộ icon ngoài Lucide, kích thước cứng bằng px.
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
const root = process.cwd(), roots = ["app", "components"], skip = ["components/ui", "app/globals.css"]
const exemptHex = ["app/layout.tsx"]  // theme-color cần giá trị tĩnh; được kiểm riêng bên dưới
const rules = [
  ["giá trị Tailwind tùy ý (w-[13px], bg-[#fff]...)", /(?:^|[\s"'`])(?!(?:has|data|aria|in|group|peer|supports|nth)-)(?:[a-z0-9-]+:)*-?[a-z]+(?:-[a-z0-9]+)*-\[[^\]\s]+\]/m],
  ["màu viết thẳng (hex, rgb, hsl, oklch)", /#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#(?=[0-9a-fA-F]*[a-fA-F])[0-9a-fA-F]{3,4}\b|(?:color|background|fill|stroke|border)\s*[:=]\s*["']?#[0-9a-fA-F]{3,8}\b|\b(?:rgb|hsl|oklch|oklab)a?\(/],
  ["bộ icon ngoài Lucide", /from ["'](?:@fortawesome|@phosphor-icons|@tabler|react-icons|@heroicons)/],
  ["<Input> có text-sm/text-xs không kèm tiền tố md: (iOS zoom khi cỡ chữ < 16px)", /<Input\b[^>]*className="[^"]*(?<![:\w-])text-(?:sm|xs)\b/],
  ["z-index ngoài thang (dùng z-raised/header/overlay/dialog/toast)", /(?:^|[\s"'`:])z-(?:\d+|\[)/],
  ["bóng ngoài shadow-float (khối phẳng; chỉ lớp nổi có bóng)", /(?:^|[\s"'`:])shadow-(?!float\b)[a-z0-9]+/],
  ["style inline cứng (width/height/margin/padding bằng px)", /style=\{\{[^}]*(?:width|height|margin|padding)\s*:\s*["']?\d+px/],
]
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(p) ? [p] : [] })
let bad = 0
for (const r of roots) for (const f of walk(join(root, r))) {
  const rel = relative(root, f); if (skip.some((s) => rel.startsWith(s))) continue
  readFileSync(f, "utf8").split("\n").forEach((line, n) => { for (const [name, re] of rules) if (re.test(line) && !(exemptHex.includes(rel) && name.startsWith("màu viết thẳng"))) { bad++; console.log(`${rel}:${n + 1}  ${name}\n    ${line.trim().slice(0, 110)}`) } })
}
// theme-color trong layout.tsx phải khớp --paper trong tokens
try {
  const css = readFileSync(join(root, "app/globals.css"), "utf8"), lay = readFileSync(join(root, "app/layout.tsx"), "utf8")
  const light = css.match(/:root\s*\{[^}]*--paper:\s*(#[0-9a-fA-F]{6})/)?.[1], dark = css.match(/\.dark\s*\{[^}]*--paper:\s*(#[0-9a-fA-F]{6})/)?.[1]
  const tc = [...lay.matchAll(/color:\s*"(#[0-9a-fA-F]{6})"/g)].map((m) => m[1].toLowerCase())
  if (!(tc.includes(light?.toLowerCase()) && tc.includes(dark?.toLowerCase()))) { bad++; console.log(`app/layout.tsx  themeColor [${tc}] không khớp --paper trong globals.css (sáng ${light}, tối ${dark})`) }
} catch (e) { bad++; console.log("không đọc được globals.css/layout.tsx để kiểm theme-color: " + e.message) }
console.log(bad ? `\n${bad} vi phạm` : "check-design: sạch")
process.exit(bad ? 1 : 0)
