// Tự kiểm các chốt chặn: mỗi chốt chặn phải XANH trên fixture sạch và ĐỎ trên fixture cố ý hỏng.
// Một chốt chặn chưa từng bắt được lỗi thì không đáng tin (design-system/PRINCIPLES.md mục 8). `bun run selftest`.
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { spawnSync } from "node:child_process"

const here = dirname(fileURLToPath(import.meta.url)), v2 = resolve(here, ".."), run = (cwd, script, args = []) => spawnSync("node", [join(v2, "scripts", script), ...args], { cwd, encoding: "utf8" })
let bad = 0; const expect = (name, got, want) => { const ok = got === want; if (!ok) bad++; console.log(`${ok ? "ok " : "SAI"}  ${name}: thoát ${got} (cần ${want})`) }
const sandbox = () => { const d = mkdtempSync(join(tmpdir(), "elc-selftest-")); mkdirSync(join(d, "app"), { recursive: true }); mkdirSync(join(d, "components/patterns"), { recursive: true }); cpSync(join(v2, "app/globals.css"), join(d, "app/globals.css")); cpSync(join(v2, "app/layout.tsx"), join(d, "app/layout.tsx")); return d }

// 1) check-design: màu viết thẳng, giá trị Tailwind tùy ý, z-index và bóng ngoài thang
{ const d = sandbox(); expect("check-design sạch", run(d, "check-design.mjs").status, 0)
  writeFileSync(join(d, "app/bad.tsx"), 'export const A = () => <div className="bg-[#fff] z-[999] shadow-md p-[11px]" style={{ color: "#ff0000" }}>x</div>\n')
  expect("check-design hỏng", run(d, "check-design.mjs").status, 1); rmSync(d, { recursive: true }) }
// 2) check-reuse: import Card ở trang, hằng chuỗi class, className hình dáng trên Pane
{ const d = sandbox(); expect("check-reuse sạch", run(d, "check-reuse.mjs").status, 0)
  writeFileSync(join(d, "app/page.tsx"), 'import { Card } from "@/components/ui/card"\nconst pane = "rounded-lg gap-0 p-6"\nexport const A = () => <Pane className="rounded-xl p-4">x</Pane>\n')
  expect("check-reuse hỏng", run(d, "check-reuse.mjs").status, 1); rmSync(d, { recursive: true }) }
// 3) check-ui-drift: sửa một file shadcn mà không khai báo
{ const d = mkdtempSync(join(tmpdir(), "elc-selftest-")); mkdirSync(join(d, "components"), { recursive: true }); cpSync(join(v2, "components/ui"), join(d, "components/ui"), { recursive: true }); cpSync(join(v2, "ui.lock.json"), join(d, "ui.lock.json"))
  expect("check-ui-drift sạch", run(d, "check-ui-drift.mjs").status, 0)
  writeFileSync(join(d, "components/ui/button.tsx"), "// sửa lén\n" + (await import("node:fs")).readFileSync(join(d, "components/ui/button.tsx"), "utf8"))
  expect("check-ui-drift hỏng", run(d, "check-ui-drift.mjs").status, 1); rmSync(d, { recursive: true }) }
// 4) trình duyệt: trang cố ý hỏng phải làm audit và audit-ux đỏ
{ const base = pathToFileURL(join(v2, "scripts/fixtures")).href
  // Phải đỏ VÌ TÌM RA LỖI (có chữ "LỖI"), không phải vì sập (không mở được trình duyệt cũng thoát mã 1).
  for (const [name, script, page] of [["audit trên trang hỏng ngữ nghĩa", "audit.mjs", "/bad-semantic.html"], ["audit-ux trên trang hỏng UX", "audit-ux.mjs", "/bad-ux.html"]]) {
    const r = run(v2, script, [base, page]); expect(name, r.status, 1)
    const found = /LỖI/.test(r.stdout); if (!found) { bad++; console.log(`SAI  ${name}: thoát 1 nhưng KHÔNG có kết quả "LỖI" (có thể script sập). stderr: ${(r.stderr || "").split("\n")[0].slice(0, 140)}`) } else console.log(`ok   ${name}: có kết quả "LỖI"`) } }
console.log(bad ? `\nselftest: ${bad} chốt chặn KHÔNG còn bắt được lỗi` : "\nselftest: mọi chốt chặn xanh trên ca đúng và đỏ trên ca sai"); process.exit(bad ? 1 : 0)
