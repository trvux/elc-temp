// Chốt chặn "một nguồn duy nhất": trang không tự dựng khối, không lặp chuỗi class, không khai báo hằng class.
// Quét theo TOÀN BỘ nội dung file (không theo từng dòng) để JSX bị Prettier xuống dòng vẫn bị bắt.
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"

const root = process.cwd()
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : [] })
const dirs = ["app", "components/patterns", "components/features"].filter((d) => { try { return statSync(join(root, d)).isDirectory() } catch { return false } })
const files = dirs.flatMap((d) => walk(join(root, d)))
if (files.length === 0) { console.log(`check-reuse: KHÔNG QUÉT ĐƯỢC FILE NÀO trong ${root} (sai thư mục làm việc?). Không có gì để kiểm thì không được báo "sạch".`); process.exit(1) }

const layoutOnly = /^(?:[a-z0-9]+:)*(?:col-span|row-span|col-start|order|self|justify-self|id)-/
let bad = 0; const lineOf = (text, idx) => text.slice(0, idx).split("\n").length
const say = (f, n, m, l) => { bad++; console.log(`${relative(root, f)}:${n}  ${m}\n    ${l.replace(/\s+/g, " ").trim().slice(0, 110)}`) }
const seen = new Map()
for (const f of files) {
  const rel = relative(root, f), isPage = rel.startsWith("app/"), text = readFileSync(f, "utf8")
  if (isPage) {
    for (const m of text.matchAll(/from ["']@\/components\/ui\/card["']/g)) say(f, lineOf(text, m.index), "trang import Card trực tiếp: dùng <Pane> (components/patterns/pane)", m[0])
    for (const m of text.matchAll(/^[ \t]*const \w+\s*=\s*["'`][^"'`\n]*\b(?:p|px|py|rounded|bg|gap)-[^"'`\n]*["'`]/gm)) say(f, lineOf(text, m.index), "hằng chuỗi class trong trang: tách thành component", m[0])
  }
  // <Pane ...>: className chỉ được là chuỗi chứa class bố cục; dạng động (cn(), template, biểu thức) không kiểm được nên cũng cấm.
  for (const m of text.matchAll(/<Pane\b((?:[^>{]|\{[^}]*\})*)>/g)) {
    const attrs = m[1], cm = attrs.match(/className\s*=\s*("([^"]*)"|\{[\s\S]*\})/); if (!cm) continue
    if (cm[2] === undefined) { say(f, lineOf(text, m.index), "<Pane className={...}> động: chỉ chấp nhận chuỗi tĩnh chứa class bố cục", m[0]); continue }
    for (const t of cm[2].split(/\s+/).filter(Boolean)) if (!layoutOnly.test(t)) say(f, lineOf(text, m.index), `<Pane className> chỉ được chứa class bố cục (col-span, order...), gặp "${t}": thêm biến thể vào Pane`, m[0])
  }
  for (const m of text.matchAll(/className="([^"]{30,})"/g)) { const k = m[1].replace(/\s+/g, " ").trim(); if (!seen.has(k)) seen.set(k, []); seen.get(k).push(`${rel}:${lineOf(text, m.index)}`) }
}
for (const [k, where] of seen) if (where.length > 1) { bad++; console.log(`class lặp ${where.length} lần: tách thành component\n    "${k.slice(0, 90)}"\n    ${where.join(", ")}`) }
console.log(bad ? `\n${bad} vi phạm` : `check-reuse: sạch (${files.length} file)`); process.exit(bad ? 1 : 0)
