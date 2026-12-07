// Tự kiểm các chốt chặn (design-system/PRINCIPLES.md mục 8). `bun run selftest`.
// Mỗi chốt chặn phải: (1) XANH trên ca đúng; (2) ĐỎ trên ca sai VÀ in đúng thông điệp của TỪNG luật (không chỉ "đỏ chung", vì đỏ có thể là sập).
// Một fixture hỏng chứa nhiều lỗi nên ta đòi mọi thông điệp mong đợi đều có mặt: luật nào hỏng sẽ làm thiếu đúng thông điệp của nó.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { spawnSync } from "node:child_process"
import { TOKENS } from "./fallback-tokens.mjs"

const here = dirname(fileURLToPath(import.meta.url)), v2 = resolve(here, ".."), fx = join(here, "fixtures")
const run = (cwd, script, args = [], env = {}) => spawnSync("node", [join(v2, "scripts", script), ...args], { cwd, encoding: "utf8", env: { ...process.env, ...env }, timeout: 180000 })
let bad = 0
const ok = (cond, label) => { if (!cond) bad++; console.log(`${cond ? "ok " : "SAI"}  ${label}`) }
const green = (name, r) => ok(r.status === 0, `${name}: xanh trên ca đúng (thoát ${r.status})`)
const red = (name, r, needles) => {
  ok(r.status === 1, `${name}: đỏ trên ca sai (thoát ${r.status})`)
  const out = (r.stdout || "") + (r.stderr || "")
  for (const n of needles) ok(out.includes(n), `${name}: bắt đúng luật "${n}"`)
}
const tmp = (p = "elc-st-") => mkdtempSync(join(tmpdir(), p))
const sandbox = () => { const d = tmp(); mkdirSync(join(d, "app"), { recursive: true }); mkdirSync(join(d, "components/patterns"), { recursive: true }); cpSync(join(v2, "app/globals.css"), join(d, "app/globals.css")); cpSync(join(v2, "app/layout.tsx"), join(d, "app/layout.tsx")); return d }
const page = (html, name = "p.html") => { const d = tmp("elc-pg-"); writeFileSync(join(d, name), html); return { base: pathToFileURL(d).href, path: "/" + name, url: pathToFileURL(join(d, name)).href, dir: d } }

// ===== 1) check-design: mỗi luật một thông điệp; JSX xuống dòng vẫn bị bắt =====
{ const d = sandbox(); green("check-design", run(d, "check-design.mjs"))
  writeFileSync(join(d, "app/bad.tsx"), [
    'export const A = () => <div className="p-[11px]">x</div>',
    'export const B = () => <div style={{ color: "#ff0000" }}>x</div>',
    'import { Camera } from "@fortawesome/react-fontawesome"',
    'export const C = () => <Input className="text-sm" />',
    'export const D = () => <div className="z-[999]">x</div>',
    'export const E = () => <div className="shadow-md">x</div>',
    'export const F = () => <div style={{ width: "120px" }}>x</div>',
    'export const G = () => <div\n  className="bg-[#fff]"\n>x</div>',
    'export const H = () => <div className="-z-10">x</div>',
    'export const I = () => <p>{"#000"}</p>',
    'export const J = () => <p>{new Intl.NumberFormat("en-US").format(5)}</p>',
    'export const K = () => <p>{(5).toLocaleString()} {new Date().toLocaleDateString("vi-VN")}</p>',
    'export const L = () => <p>{new Intl.DateTimeFormat("vi-VN").format(new Date())} {new Date().toLocaleTimeString ()} {Intl.ListFormat}</p>',
    'export const M = () => <div className="transition-opacity duration-700 ease-in-out !duration-300">x</div>',
  ].join("\n") + "\n")
  red("check-design", run(d, "check-design.mjs"), ["giá trị Tailwind tùy ý", "màu viết thẳng", "bộ icon ngoài Lucide", "<Input> có text-sm", "z-index ngoài thang", "bóng ngoài thang", "thời lượng/đường cong ngoài token", "style inline cứng", "định dạng số/ngày ngoài lib/format.ts"])
  writeFileSync(join(d, "app/good-motion.tsx"), '// hiệu ứng ease-out giống Rex, không phải shadow-md\nexport const N = () => <div className="shadow-lift shadow-surface shadow-float transition-opacity duration-base ease-sheet edge">x</div>\n')
  writeFileSync(join(d, "app/trap.tsx"), 'export const B = () => <input accept="image/*" />\nexport const C = () => <div className="shadow-md duration-300">x</div>\nexport const E = () => <a href="https://a.vn/b//c" className="ease-in">y</a>\n')
  { const o = run(d, "check-design.mjs").stdout; ok(/trap\.tsx:2\b/.test(o) && /trap\.tsx:3\b/.test(o), "check-design: chuỗi giống chú thích (image/*, a//b) không làm mất vi phạm phía sau"); rmSync(join(d, "app/trap.tsx")) }
  ok(!/good-motion\.tsx/.test(run(d, "check-design.mjs").stdout), "check-design: token bóng/chuyển động mới (shadow-lift, duration-base, ease-sheet, edge) không bị báo")
  const out = run(d, "check-design.mjs").stdout; ok(/bad\.tsx:(8|9|10)\b/.test(out), "check-design: bắt JSX bị xuống dòng (className ở dòng riêng)"); ok(/bad\.tsx:11\b/.test(out) && /bad\.tsx:12\b/.test(out), "check-design: bắt -z-10 và hex dạng chuỗi '#000'")
  rmSync(d, { recursive: true })
  const d2 = sandbox(); writeFileSync(join(d2, "app/layout.tsx"), readFileSync(join(d2, "app/layout.tsx"), "utf8").replace(/color: "#10120f"/, 'color: "#000000"'))
  red("check-design (theme-color lệch token)", run(d2, "check-design.mjs"), ["themeColor"]); rmSync(d2, { recursive: true })
  // components/ui: z-50 chỉ cho dialog; lớp nổi khác phải z-popover / z-tooltip
  { const d2 = sandbox(); mkdirSync(join(d2, "components/ui"), { recursive: true })
    writeFileSync(join(d2, "components/ui/popover.tsx"), 'export const P = () => <div className="z-popover">x</div>\n'); writeFileSync(join(d2, "components/ui/dialog.tsx"), 'export const D = () => <div className="z-50">x</div>\n'); writeFileSync(join(d2, "components/ui/sheet.tsx"), 'export const S = () => <div className="z-50">x</div>\n'); writeFileSync(join(d2, "components/ui/alert-dialog.tsx"), 'export const A = () => <div className="z-50">x</div>\n'); writeFileSync(join(d2, "components/ui/drawer.tsx"), 'export const R = () => <div className="z-50">x</div>\n'); writeFileSync(join(d2, "components/ui/tooltip.tsx"), 'export const T = () => <div className="z-tooltip">x</div>\n')
    green("check-design (z đúng vai trò trong components/ui)", run(d2, "check-design.mjs"))
    writeFileSync(join(d2, "components/ui/tooltip.tsx"), 'export const T = () => <div className="z-50">x</div>\n'); writeFileSync(join(d2, "components/ui/menu.tsx"), 'export const M = () => <div className="z-[999] !z-50 z-(--x)">x</div>\n')
    red("check-design (z-50 sai chỗ trong components/ui)", run(d2, "check-design.mjs"), ["tầng z-50 sai vai trò", "tầng z-[999] sai vai trò", "tầng z-(--x) sai vai trò"]); rmSync(d2, { recursive: true }) }
  const d3 = tmp(); red("check-design (không có file nào để quét)", run(d3, "check-design.mjs"), ["KHÔNG QUÉT ĐƯỢC"]); rmSync(d3, { recursive: true }) }

// ===== 2) check-reuse =====
{ const d = sandbox(); green("check-reuse", run(d, "check-reuse.mjs"))
  writeFileSync(join(d, "app/page.tsx"), ['import { Card } from "@/components/ui/card"', 'const pane = "rounded-lg gap-0 p-6"', 'export const A = () => <Pane className="rounded-xl p-4">x</Pane>', 'export const B = () => <Pane\n  className="bg-card"\n>x</Pane>', 'export const C = () => <Pane className={cn("a", b)}>x</Pane>',
    'export const D = () => <div className="flex items-center justify-between gap-4 border-b p-4 text-sm">x</div>', 'export const E = () => <div className="flex items-center justify-between gap-4 border-b p-4 text-sm">y</div>'].join("\n") + "\n")
  red("check-reuse", run(d, "check-reuse.mjs"), ["trang import Card trực tiếp", "hằng chuỗi class trong trang", "<Pane className> chỉ được chứa class bố cục", "<Pane className={...}> động", "class lặp 2 lần"])
  ok(/page\.tsx:(4|5|6)\b/.test(run(d, "check-reuse.mjs").stdout), "check-reuse: bắt <Pane> bị xuống dòng"); rmSync(d, { recursive: true })
  const d3 = tmp(); red("check-reuse (không có file nào để quét)", run(d3, "check-reuse.mjs"), ["KHÔNG QUÉT ĐƯỢC"]); rmSync(d3, { recursive: true }) }

// ===== 3) check-ui-drift: đổi, thêm, xoá file =====
{ const mk = () => { const d = tmp(); mkdirSync(join(d, "components"), { recursive: true }); cpSync(join(v2, "components/ui"), join(d, "components/ui"), { recursive: true }); cpSync(join(v2, "ui.lock.json"), join(d, "ui.lock.json")); return d }
  let d = mk(); green("check-ui-drift", run(d, "check-ui-drift.mjs"))
  writeFileSync(join(d, "components/ui/button.tsx"), "// sửa lén\n" + readFileSync(join(d, "components/ui/button.tsx"), "utf8")); writeFileSync(join(d, "components/ui/moi.tsx"), "export {}\n"); rmSync(join(d, "components/ui/badge.tsx"))
  red("check-ui-drift", run(d, "check-ui-drift.mjs"), ["~ button.tsx", "+ moi.tsx", "- badge.tsx"])
  writeFileSync(join(d, "components/ui/separator.tsx"), "// sửa lén không ghi lý do\n" + readFileSync(join(d, "components/ui/separator.tsx"), "utf8"))
  const r = run(d, "check-ui-drift.mjs", ["--update"]); ok(r.status === 1 && /TỪ CHỐI --update/.test(r.stdout), "check-ui-drift: --update từ chối khi file đổi mà chưa ghi lý do"); rmSync(d, { recursive: true }) }

// ===== 4) audit và audit-ux: ca đúng xanh; ca hỏng in đủ thông điệp của từng luật =====
{ const W = { AUDIT_WIDTHS: "390" }, base = pathToFileURL(fx).href
  green("audit (fixture đúng)", run(v2, "audit.mjs", [base, "/good.html"], W))
  red("audit (fixture hỏng)", run(v2, "audit.mjs", [base, "/bad-semantic.html"], W), ["thiếu html[lang]", "số h1 =", "lần nhảy cấp tiêu đề", "thiếu <header>", "số <main> !=", "thiếu <footer>", "<nav> thiếu tên", "<section> không có tên", "thiếu skip link", "<img> thiếu alt", "<table> thiếu caption", "có ô nhập không có nhãn", "có <a> thiếu href", "<ul>/<ol> có con không phải <li>", "id trùng nhau", "svg độc lập thiếu role=img", "vùng bấm nhỏ hơn 24px", "CUỘN NGANG", "bị cắt nội dung"])
  green("audit-ux (fixture đúng)", run(v2, "audit-ux.mjs", [base, "/good.html"]))
  red("audit-ux (fixture hỏng)", run(v2, "audit-ux.mjs", [base, "/bad-ux.html"]), ["CLS", "meta viewport chặn zoom", "ô nhập có cỡ chữ < 16px", "tabindex > 0", "z-index ngoài thang", "không thấy dấu focus", "hoạt ảnh vẫn chạy khi bật prefers-reduced-motion", "cuộn ngang", "bị thanh dính"]) }

// ===== 5) contrast-stage =====
{ const mk = (fg) => page(`<!DOCTYPE html><html lang="vi"><body style="margin:0;background:#fff"><main><p style="font:20px system-ui;color:${fg}">Văn bản thử độ tương phản</p></main></body></html>`)
  let p = mk("#111111"); green("contrast-stage", run(v2, "contrast-stage.mjs", [p.url])); rmSync(p.dir, { recursive: true })
  p = mk("#aaaaaa"); red("contrast-stage (chữ nhạt)", run(v2, "contrast-stage.mjs", [p.url]), ["LỖI"]); rmSync(p.dir, { recursive: true })
  // thanh dính đáy (nền đậm) nằm ngoài main trên trang dài: nội dung đen trên trắng phía sau thanh KHÔNG được báo lỗi (ca thật từng đỏ nhầm ở #144)
  const long = (barFg) => page(`<!DOCTYPE html><html lang="vi"><body style="margin:0;background:#fff;font:16px system-ui"><main>${Array.from({ length: 60 }, (_, i) => `<p style="color:#111;margin:0;padding:8px 16px">Dòng nội dung ${i}</p>`).join("")}</main><div style="position:fixed;left:0;right:0;bottom:0;height:72px;background:#111"><a href="#" style="color:${barFg};display:block;padding:24px 16px">Gửi bản vẽ</a></div></body></html>`)
  p = long("#ffffff"); green("contrast-stage (thanh dính đè nội dung, chữ trong thanh rõ)", run(v2, "contrast-stage.mjs", [p.url])); rmSync(p.dir, { recursive: true })
  p = long("#222222"); red("contrast-stage (chữ trong thanh dính mờ vẫn bị bắt)", run(v2, "contrast-stage.mjs", [p.url.replace(/$/, "")], { SEL: "main *, div a" }), ["LỖI"]); rmSync(p.dir, { recursive: true })
  p = page('<!DOCTYPE html><html lang="vi"><body><p>không có main</p></body></html>'); red("contrast-stage (không có <main>)", run(v2, "contrast-stage.mjs", [p.url]), ["KHÔNG ĐO ĐƯỢC chữ nào"]); rmSync(p.dir, { recursive: true }) }

// ===== 6) check-diacritics: dòng cách đủ / chặt / lớp chưa áp =====
{ const css = (lh) => ".md\\:text-d{font-size:56px;line-height:" + lh + "}.md\\:text-h{font-size:40px;line-height:" + lh + "}.text-l{font-size:24px;line-height:" + lh + "}.text-base{font-size:16px;line-height:" + lh + "}.text-sm{font-size:14px;line-height:" + lh + "}.text-xs{font-size:12px;line-height:" + lh + "}.font-mono{font-family:monospace}.uppercase{text-transform:uppercase}.leading-normal{line-height:" + lh + "}"
  const mk = (lh) => page(`<!DOCTYPE html><html lang="vi"><head><style>body{margin:0;font-family:system-ui}${css(lh)}</style></head><body><p>x</p></body></html>`)
  let p = mk("1.6"); green("check-diacritics (dòng cách rộng)", run(v2, "check-diacritics.mjs", [p.url])); rmSync(p.dir, { recursive: true })
  p = mk("1.0"); red("check-diacritics (dòng cách chặt)", run(v2, "check-diacritics.mjs", [p.url]), ["CHẶT"]); rmSync(p.dir, { recursive: true })
  p = page('<!DOCTYPE html><html lang="vi"><body><p>trang trần</p></body></html>'); red("check-diacritics (lớp chưa áp)", run(v2, "check-diacritics.mjs", [p.url]), ["KHÔNG ĐO ĐƯỢC"]); rmSync(p.dir, { recursive: true }) }

// ===== 7) check-balance: ba hàng rào =====
{ const mk = (body) => page(`<!DOCTYPE html><html lang="vi"><head><style>:root{--paper:#fff;--ink:#141412}body{margin:0;background:var(--paper);color:var(--ink)}</style></head><body><main>${body}</main></body></html>`)
  let p = mk('<p style="padding:20px">Trang trung tính</p>'); green("check-balance", run(v2, "check-balance.mjs", [p.base, p.path, "--enforce"])); rmSync(p.dir, { recursive: true })
  p = mk('<div style="height:500px;background:#2255dd"></div>'); red("check-balance (quá nhiều màu)", run(v2, "check-balance.mjs", [p.base, p.path, "--enforce"]), ["màu > 2%"]); rmSync(p.dir, { recursive: true })
  p = mk('<div style="height:600px;background:var(--ink)"></div>'); red("check-balance (quá nhiều ink)", run(v2, "check-balance.mjs", [p.base, p.path, "--enforce"]), ["ink > 25%"]); rmSync(p.dir, { recursive: true })
  p = page("<!DOCTYPE html><html><body><p>không có token</p></body></html>"); const r = run(v2, "check-balance.mjs", [p.base, p.path, "--enforce"]); ok(r.status !== 0 && /không đọc được --paper\/--ink/.test((r.stdout || "") + (r.stderr || "")), "check-balance: báo đúng lý do khi không đọc được token"); rmSync(p.dir, { recursive: true }) }

// ===== 8) gen-fallback --check: màu và alpha =====
{ const tok = TOKENS
  const vars = tok.map((t) => `--${t}:${t === "border" ? "rgba(20,20,18,.14)" : "#808080"}`).join(";")
  const p = page(`<!DOCTYPE html><html lang="vi"><head><style>:root{--ink:#141412;--paper:#fff;${vars}}.dark{--ink:#ececea;--paper:#10120f;${vars}}</style></head><body><p>x</p></body></html>`)
  const d = tmp(); mkdirSync(join(d, "app"), { recursive: true }); const derived = ":root, .dark, .inverse {\n    --card: color-mix(in srgb, var(--ink) 5%, var(--paper));\n    --sidebar: var(--card);\n}\n"
  writeFileSync(join(d, "app/globals.css"), derived + "/* FALLBACK:BEGIN */\n/* FALLBACK:END */\n")
  ok(run(d, "gen-fallback.mjs", [p.url, "--write"]).status === 0, "gen-fallback: ghi được khối dự phòng")
  green("gen-fallback --check (vừa ghi)", run(d, "gen-fallback.mjs", [p.url, "--check"]))
  const css = readFileSync(join(d, "app/globals.css"), "utf8")
  writeFileSync(join(d, "app/globals.css"), css.replace("rgba(20, 20, 18, 0.14)", "rgba(20, 20, 18, 0.9)")); red("gen-fallback --check (alpha 0,14 thành 0,9)", run(d, "gen-fallback.mjs", [p.url, "--check"]), ["LỆCH"])
  writeFileSync(join(d, "app/globals.css"), css.replace("#808080", "#a0a0a0")); red("gen-fallback --check (màu lệch 32 bậc)", run(d, "gen-fallback.mjs", [p.url, "--check"]), ["LỆCH"])
  writeFileSync(join(d, "app/globals.css"), css.replace("#808080", "#818181")); green("gen-fallback --check (lệch 1 bậc vẫn chấp nhận)", run(d, "gen-fallback.mjs", [p.url, "--check"]))
  // token dẫn xuất mới dùng color-mix() mà quên thêm vào fallback-tokens.mjs phải bị bắt
  writeFileSync(join(d, "app/globals.css"), css.replace(":root, .dark, .inverse {", ":root, .dark, .inverse {\n    --quen-them: color-mix(in srgb, red 50%, white);")); red("gen-fallback --check (token color-mix chưa có trong danh sách)", run(d, "gen-fallback.mjs", [p.url, "--check"]), ["quen-them"])
  rmSync(d, { recursive: true }); rmSync(p.dir, { recursive: true }) }

// ===== 8b) audit-offline: thông báo mất mạng =====
{ const base = pathToFileURL(fx).href
  green("audit-offline (có thông báo)", run(v2, "audit-offline.mjs", [base, "/good-offline.html"]))
  red("audit-offline (không có thông báo)", run(v2, "audit-offline.mjs", [base, "/bad-offline.html"]), ["không hiện thông báo khi mất mạng"]) }
// ===== 9) audit-env: luật ổn định theo môi trường người dùng =====
{ const base = pathToFileURL(fx).href
  green("audit-env (fixture đúng)", run(v2, "audit-env.mjs", [base, "/good.html"]))
  red("audit-env (fixture hỏng)", run(v2, "audit-env.mjs", [base, "/bad-env.html"]), ["không có outline khi focus", "cố định/dính còn hiện", "cuộn ngang", "thanh cố định/dính chiếm", "chữ bị cắt khi tăng khoảng cách chữ", "ellipsis nhưng không có title", "ảnh không tải được", "chưa bị vô hiệu (gửi hai lần được)", "> 200ms", "liên kết #khong-co-o-nay không trỏ tới phần tử nào", "không phải ô nhập có thể focus", "thiếu autocomplete", "chỉ có icon, không có nhãn", "phóng 400% (320x256): LỖI"])
  red("audit-env (thanh dính che focus)", run(v2, "audit-env.mjs", [base, "/bad-sticky.html"]), ["focus bị che bởi thanh dính/cố định"])
  red("audit-env (tiêu đề trang trùng)", run(v2, "audit-env.mjs", [base, "/good.html", "/good-copy.html"]), ["tiêu đề trang trùng với /good.html"])
  red("audit-env (bàn phím ảo che ô nhập)", run(v2, "audit-env.mjs", [base, "/bad-kb.html"]), ["bị che bởi", "khi focus ở cửa sổ 320px"]) }

// ===== 10) audit-dialog: bẫy focus, tầng lớp nổi, Esc, trả focus =====
{ const base = pathToFileURL(fx).href
  green("audit-dialog (hộp thoại đúng)", run(v2, "audit-dialog.mjs", [base, "/good-dialog.html"]))
  green("audit-dialog --require-menu (có hộp chứa menu)", run(v2, "audit-dialog.mjs", [base, "/good-dialog.html", "--require-menu"]))
  red("audit-dialog --require-menu (không hộp nào chứa menu)", run(v2, "audit-dialog.mjs", [base, "/bad-alert.html", "--require-menu"]), ["bắt buộc có ít nhất một hộp thoại chứa menu"])
  red("audit-dialog (hộp xác nhận nguy hiểm mở sai focus)", run(v2, "audit-dialog.mjs", [base, "/bad-alert.html"]), ["focus rơi đúng vào nút nguy hiểm"])
  red("audit-dialog (hộp thoại hỏng)", run(v2, "audit-dialog.mjs", [base, "/bad-dialog.html"]), ["focus chưa vào trong", "không bẫy focus", "sai tầng z-index", "Esc không đóng được hộp thoại", "toast có z-index 999999999, phải là 60"]) }

// ===== 10b) audit-visual: bề mặt nổi tách khỏi nền, có bo góc (lỗi thật: kính mờ trắng trên trắng, sheet vuông) =====
{ const base = pathToFileURL(fx).href
  green("audit-visual (thanh header, menu toàn màn hình, bảng menu đúng)", run(v2, "audit-visual.mjs", [base, "/good-visual.html"]))
  red("audit-visual (bề mặt cùng màu nền, vuông góc)", run(v2, "audit-visual.mjs", [base, "/bad-visual.html"]), ["header không tràn ngang", "header bo góc", "header không có đường chân", "menu điện thoại không phủ toàn màn hình", "nút đóng lệch chỗ nút mở", "menu điện thoại không có nền trang đặc", "không bo góc phía quay vào trang", "bảng menu lớn không bo góc", "bảng menu lớn không tách khỏi nền"])
  red("audit-visual (trang hero: header không ẩn/không trượt, thiếu nút menu)", run(v2, "audit-visual.mjs", [base, "/bad-visual-hero.html"]), ["header phải ẩn ở màn đầu", "header không trượt xuống", "không có nút mở menu"]) }

// ===== 11) audit-layout: toàn vẹn bố cục (khối tràn, khối lệch, cuộn lồng, kéo cả trang) =====
{ const base = pathToFileURL(fx).href, W = { AUDIT_WIDTHS: "820" }
  green("audit-layout (fixture đúng)", run(v2, "audit-layout.mjs", [base, "/good.html"], W))
  green("audit-layout (bố cục hợp lệ: hero hẹp, transform, full-bleed, cha inline)", run(v2, "audit-layout.mjs", [base, "/good-layout.html"], W))
  red("audit-layout (fixture hỏng)", run(v2, "audit-layout.mjs", [base, "/bad-layout.html"], W), ["tràn khỏi khung cha", "khung cắt mất nội dung ngang", "khối cùng cấp lệch độ rộng", "thiếu overscroll-behavior-x: contain", "vùng cuộn lồng nhau cùng chiều", "làm dịch cả trang"]) }

console.log(bad ? `\nselftest: ${bad} kiểm tra SAI (chốt chặn không còn bắt được lỗi, hoặc báo sai lý do)` : "\nselftest: mọi chốt chặn xanh trên ca đúng, đỏ trên ca sai và in đúng luật")
process.exit(bad ? 1 : 0)
