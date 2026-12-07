// Đo thật độ cao ký tự tiếng Việt (dấu chồng) so với line-height của từng bậc chữ. Dùng: node scripts/check-diacritics.mjs http://localhost:3199/
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, warm } from "./browser.mjs"
const exe = CHROME
const roles = [["text-d", "md:text-d", 56], ["text-h", "md:text-h", 40], ["text-l", "text-l", 24], ["text-base", "text-base", 16], ["text-sm", "text-sm", 14], ["nhãn mono hoa", "font-mono text-xs leading-normal uppercase", 12]]
const b = await puppeteer.launch({ executablePath: exe, headless: true, userDataDir: profile("dia-profile"), args: launchArgs }); const p = await b.newPage(); await p.setViewport({ width: 1440, height: 900 })
await warm(b, process.argv[2])
await p.goto(process.argv[2], { waitUntil: "networkidle0" })
const rows = await p.evaluate(async (roles) => {
  await document.fonts.ready; const c = document.createElement("canvas").getContext("2d"); const fam = getComputedStyle(document.body).fontFamily; const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-mono") || "monospace"
  const top = "ẬẶỆỘỔỂẨẲẪỖỄỀẦỒỜỪỨẾẤỐỚỮỰỴỶỸỲÝỈĨỊ", low = "ịụọặậệộỵỷỹỳýẹẻẽg,jpqy;"
  return roles.map(([n, cls, want]) => { const el = document.createElement("span"); el.className = cls; el.textContent = "x"; document.body.appendChild(el); const cs = getComputedStyle(el); const size = parseFloat(cs.fontSize), lh = parseFloat(cs.lineHeight) / size; el.remove(); const w = 400; const BIG = 1000; /* đo ở cỡ 1000px rồi quy tỉ lệ: khung ký tự bị làm tròn thành số nguyên (khác nhau giữa Mac và Linux) nên đo ở cỡ thật sẽ sai tới ~2px */ c.font = `${w} ${BIG}px ${cls.includes("font-mono") ? cs.fontFamily : fam}`; const t = c.measureText(top), l = c.measureText(low); const asc = +(t.actualBoundingBoxAscent * size / BIG).toFixed(1), desc = +(l.actualBoundingBoxDescent * size / BIG).toFixed(1), lhPx = size * lh
    return { n, want, size, lhPx: +lhPx.toFixed(1), ink: +(asc + desc).toFixed(1), asc: +asc.toFixed(1), desc: +desc.toFixed(1), minLH: +((asc + desc) / size).toFixed(3) } })
}, roles)
let bad = 0
for (const r of rows) { const wrong = r.size !== r.want; const ok = !wrong && r.lhPx >= r.ink; if (!ok) bad++; if (wrong) { console.log(`${r.n.padEnd(13)} KHÔNG ĐO ĐƯỢC: cỡ chữ đo ra ${r.size}px nhưng token là ${r.want}px (lớp chưa được áp: trang phải dùng bậc chữ này để Tailwind sinh ra lớp)`); continue } console.log(`${r.n.padEnd(13)} ${String(r.size).padStart(2)}px  line-height ${String(r.lhPx).padStart(5)}px  ink dấu chồng ${String(r.ink).padStart(5)}px (lên ${r.asc} + xuống ${r.desc})  cần line-height tối thiểu ${r.minLH}  ${ok ? "đạt" : "CHẶT: dấu có thể đụng dòng trên/dưới"}`) }
await b.close(); process.exit(bad ? 1 : 0)
