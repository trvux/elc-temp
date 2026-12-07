// Chốt chặn "một nguồn duy nhất": trang không tự dựng khối, không lặp chuỗi class, không khai báo hằng class.
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
const root = process.cwd()
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(p) ? [p] : [] })
const files = ["app", "components/patterns", "components/features"].flatMap((d) => { try { return walk(join(root, d)) } catch { return [] } })
const layoutOnly = /^(?:[a-z0-9]+:)*(?:col-span|row-span|col-start|order|self|justify-self|id)-/
let bad = 0; const say = (f, n, m, l) => { bad++; console.log(`${relative(root, f)}:${n}  ${m}\n    ${l.trim().slice(0, 110)}`) }
const seen = new Map()
for (const f of files) {
  const rel = relative(root, f), isPage = rel.startsWith("app/")
  readFileSync(f, "utf8").split("\n").forEach((line, i) => {
    if (isPage && /from ["']@\/components\/ui\/card["']/.test(line)) say(f, i + 1, "trang import Card trực tiếp: dùng <Pane> (components/patterns/pane)", line)
    if (isPage && /^\s*const \w+\s*=\s*["'`][^"'`]*\b(?:p|px|py|rounded|bg|gap)-[^"'`]*["'`]/.test(line)) say(f, i + 1, "hằng chuỗi class trong trang: tách thành component", line)
    for (const m of line.matchAll(/<Pane\b[^>]*?className="([^"]*)"/g)) for (const t of m[1].split(/\s+/).filter(Boolean)) if (!layoutOnly.test(t)) say(f, i + 1, `<Pane className> chỉ được chứa class bố cục (col-span, order...), gặp "${t}": thêm biến thể vào Pane`, line)
    for (const m of line.matchAll(/className="([^"]{30,})"/g)) { const k = m[1].trim(); if (!seen.has(k)) seen.set(k, []); seen.get(k).push(`${rel}:${i + 1}`) }
  })
}
for (const [k, where] of seen) if (where.length > 1) { bad++; console.log(`class lặp ${where.length} lần: tách thành component\n    "${k.slice(0, 90)}"\n    ${where.join(", ")}`) }
console.log(bad ? `\n${bad} vi phạm` : "check-reuse: sạch"); process.exit(bad ? 1 : 0)
