// Lint thiết kế ELC (chạy trong CI). Cấm: giá trị Tailwind tùy ý, màu viết thẳng, bộ icon ngoài Lucide, kích thước cứng bằng px,
// z-index và bóng ngoài thang. Quét theo TOÀN BỘ nội dung file (JSX xuống dòng vẫn bị bắt). components/ui và app/globals.css được miễn.
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"

const root = process.cwd(), roots = ["app", "components"], skip = ["components/ui", "app/globals.css"]
const hexInLayoutOk = /themeColor|color:\s*"#/  // theme-color cần giá trị tĩnh; chỉ những dòng này của layout.tsx được miễn, và được kiểm khớp token ở dưới
const rules = [
  ["giá trị Tailwind tùy ý (w-[13px], bg-[#fff]...)", /(?:^|[\s"'`])(?!(?:has|data|aria|in|group|peer|supports|nth)-)(?:[a-z0-9-]+:)*-?[a-z]+(?:-[a-z0-9]+)*-\[[^\]\s]+\]/gm],
  ["màu viết thẳng (hex, rgb, hsl, oklch)", /["'`]#[0-9a-fA-F]{3,8}["'`]|#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#(?=[0-9a-fA-F]*[a-fA-F])[0-9a-fA-F]{3,4}\b|(?:color|background|fill|stroke|border)\s*[:=]\s*["']?#[0-9a-fA-F]{3,8}\b|\b(?:rgb|hsl|oklch|oklab)a?\(/g],
  ["bộ icon ngoài Lucide", /from ["'](?:@fortawesome|@phosphor-icons|@tabler|react-icons|@heroicons)/g],
  ["<Input> có text-sm/text-xs không kèm tiền tố md: (iOS zoom khi cỡ chữ < 16px)", /<Input\b[^>]*className="[^"]*(?<![:\w-])text-(?:sm|xs)\b/g],
  ["z-index ngoài thang (dùng z-raised/header/overlay/dialog/popover/tooltip/toast)", /(?:^|[\s"'`:!\[])-?z-(?:\d+|\[|\()/gm],
  ["bóng ngoài thang (shadow-surface / shadow-lift / shadow-float, ADR-0013; khối phẳng không bóng)", /(?:^|[\s"'`:!])shadow-(?!(?:float|lift|surface)\b)[a-z0-9]+/gm],
  ["thời lượng/đường cong ngoài token (duration-fast/base/morph/sheet/reveal, ease-sheet/morph/reveal/spring; rules/interaction-motion.md)", /(?:^|[\s"'`:!])(?:duration-\d+|delay-\d+|ease-(?:linear|in|out|in-out)\b)/gm],
  ["định dạng số/ngày ngoài lib/format.ts (dùng formatVnd, formatNumber, formatDate, formatTime: vi-VN, Asia/Ho_Chi_Minh)", /\bIntl\.[A-Za-z]+|\.toLocale[A-Za-z]*String\s*\(/g],
  ["style inline cứng (width/height/margin/padding bằng px)", /style=\{\{[^}]*(?:width|height|margin|padding)\s*:\s*["']?\d+px/g],
]
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|css)$/.test(p) ? [p] : [] })
const files = roots.flatMap((r) => { try { return walk(join(root, r)) } catch { return [] } }).filter((f) => !skip.some((s) => relative(root, f).startsWith(s)))
if (files.length === 0) { console.log(`check-design: KHÔNG QUÉT ĐƯỢC FILE NÀO trong ${root} (sai thư mục làm việc?).`); process.exit(1) }

let bad = 0
for (const f of files) {
  const rel = relative(root, f), text = readFileSync(f, "utf8"), lines = text.split("\n")
  // chú thích (// và /* */) không phải mã: thay bằng khoảng trắng (giữ số dòng) cho luật bóng và chuyển động, để câu chữ mô tả không bị báo nhầm.
  // Giới hạn đã biết: chữ "ease-in-out" nằm trong CHUỖI văn bản (title, nhãn) vẫn bị báo; viết lại câu chữ (vd "mượt dần") thay vì nới luật.
  // CHỈ bỏ dạng chú thích chắc chắn: {/* */} của JSX, /* */ mở ở đầu dòng, // ở đầu dòng hoặc sau khoảng trắng. Chuỗi như accept="image/*"
  // hay "a//b" KHÔNG được làm mất vi phạm phía sau (selftest có ca đỏ cho cả hai).
  const code = text.replace(/\{\/\*[\s\S]*?\*\/\}|^[ \t]*\/\*[\s\S]*?\*\/|(?:^|[ \t])\/\/[^\n]*/gm, (m) => m.replace(/[^\n]/g, " "))
  for (const [name, re] of rules) for (const m of (/^(bóng|thời lượng)/.test(name) ? code : text).matchAll(re)) {
    const line = text.slice(0, m.index).split("\n").length, src = lines[line - 1]
    if (rel === "app/layout.tsx" && name.startsWith("màu viết thẳng") && hexInLayoutOk.test(src)) continue
    bad++; console.log(`${rel}:${line}  ${name}\n    ${src.trim().slice(0, 110)}`)
  }
}

// Tầng z-index trong components/ui (file shadcn): z-50 chỉ dành cho hộp thoại; lớp nổi khác phải dùng z-popover / z-tooltip (ADR-0011).
const DIALOG_UI = /^components\/ui\/(?:dialog|sheet|drawer|alert-dialog)\.tsx$/
try {
  for (const f of walk(join(root, "components/ui"))) {
    const rel = relative(root, f), text = readFileSync(f, "utf8"), lines = text.split("\n")
    for (const m of text.matchAll(/(?:^|[\s"'`:!\[])-?z-(\d+|\[[^\]]*\]|\([^)]*\))/gm)) {
      const n = m[1], ok = n === "10" || n === "0" || (n === "50" && DIALOG_UI.test(rel))
      if (ok) continue
      const line = text.slice(0, m.index).split("\n").length
      bad++; console.log(`${rel}:${line}  tầng z-${n} sai vai trò (z-50 chỉ cho dialog/sheet/drawer/alert-dialog; menu, select, popover dùng z-popover; tooltip dùng z-tooltip)\n    ${lines[line - 1].trim().slice(0, 110)}`)
    }
  }
} catch (e) { if (e.code !== "ENOENT") { bad++; console.log("không đọc được components/ui: " + e.message) } }
// theme-color trong layout.tsx phải khớp màu giấy (--c-paper) trong tokens, sáng và tối
try {
  const css = readFileSync(join(root, "app/globals.css"), "utf8"), lay = readFileSync(join(root, "app/layout.tsx"), "utf8")
  const light = css.match(/:root\s*\{[^}]*--c-paper:\s*(#[0-9a-fA-F]{6})/)?.[1], dark = css.match(/\.dark\s*\{[^}]*--c-paper:\s*(#[0-9a-fA-F]{6})/)?.[1]
  const tc = [...lay.matchAll(/color:\s*"(#[0-9a-fA-F]{6})"/g)].map((m) => m[1].toLowerCase())
  if (!(light && dark && tc.includes(light.toLowerCase()) && tc.includes(dark.toLowerCase()))) { bad++; console.log(`app/layout.tsx  themeColor [${tc}] không khớp --c-paper trong globals.css (sáng ${light}, tối ${dark})`) }
} catch (e) { bad++; console.log("không đọc được globals.css/layout.tsx để kiểm theme-color: " + e.message) }
console.log(bad ? `\n${bad} vi phạm` : `check-design: sạch (${files.length} file)`)
process.exit(bad ? 1 : 0)
