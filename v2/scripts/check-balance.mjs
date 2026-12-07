// Đo tỉ lệ diện tích màu 60-30-10 trên ảnh chụp thật. Dùng: node scripts/check-balance.mjs <base> / /mau [--enforce]
// Mặc định chỉ báo cáo (thoát 0). --enforce: thoát 1 nếu vi phạm ba hàng rào (rules/color-balance.md).
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, retry, warm } from "./browser.mjs"
const [base, ...rest] = process.argv.slice(2), enforce = rest.includes("--enforce"), paths = rest.filter((a) => a.startsWith("/"))
const LIMITS = { trungTinhMin: 0.75, inkMax: 0.25, mauMax: 0.02 }  // ba hàng rào, chủ dự án chốt "theo Rex" (rules/color-balance.md)
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile("balance-profile"), args: [...launchArgs, "--disable-lcd-text"]  /* khử răng cưa LCD làm viền chữ có sắc độ giả trên Linux */ })
await warm(b, base + (paths[0] || "/"))
let bad = 0
for (const path of paths.length ? paths : ["/"]) for (const [w, mode] of [[1440, "light"], [1440, "dark"], [390, "light"], [390, "dark"]]) { await retry(`${path} @${w}`, async () => {
  const p = await b.newPage(); await p.setViewport({ width: w, height: 900 }); await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: mode }, { name: "prefers-reduced-motion", value: "reduce" }])
  await p.goto(base + path, { waitUntil: "networkidle0" }); await p.evaluate((m) => document.documentElement.classList.toggle("dark", m === "dark"), mode); await new Promise((r) => setTimeout(r, 500))
  for (let k = 0; k < 2; k++) { const hh = await p.evaluate(() => document.documentElement.scrollHeight); await p.setViewport({ width: w, height: Math.min(hh, 9000) }); await new Promise((r) => setTimeout(r, 300)) }
  const r = await p.evaluate(async (b64) => {
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode(); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0)
    const cs = getComputedStyle(document.documentElement), rgb = (v) => { const m = document.createElement("i"); m.style.color = v; document.body.appendChild(m); const o = getComputedStyle(m).color.match(/[\d.]+/g).slice(0, 3).map(Number); m.remove(); return o }
    const lum = (r, g, bl) => (0.2126 * r + 0.7152 * g + 0.0722 * bl) / 255, paper = lum(...rgb(cs.getPropertyValue("--paper"))), ink = lum(...rgb(cs.getPropertyValue("--ink")))
    if (!(Math.abs(ink - paper) > 0.2)) throw new Error("không đọc được --paper/--ink (token đổi tên?): paper=" + paper + " ink=" + ink)
    const d = x.getImageData(0, 0, c.width, c.height).data; let nen = 0, phu = 0, nhan = 0, mau = 0, n = 0
    for (let i = 0; i < d.length; i += 4) { n++; const R = d[i], G = d[i + 1], B = d[i + 2]; if (Math.max(R, G, B) - Math.min(R, G, B) > 28) { mau++; continue } const t = (lum(R, G, B) - paper) / (ink - paper); if (t < 0.045) nen++; else if (t < 0.55) phu++; else nhan++ }
    return { nen: nen / n, phu: phu / n, nhan: nhan / n, mau: mau / n } }, await p.screenshot({ encoding: "base64" }))
  const out = []; if (r.nen + r.phu < LIMITS.trungTinhMin) out.push("trung tính < 75%"); if (r.nhan > LIMITS.inkMax) out.push("ink > 25%"); if (r.mau > LIMITS.mauMax) out.push("màu > 2%"); if (out.length) bad++
  const f = (v) => (v * 100).toFixed(0).padStart(2) + "%"
  console.log(`${(path + " @" + w).padEnd(16)} ${mode.padEnd(5)} nền ${f(r.nen)} | bề mặt phụ ${f(r.phu)} | ink ${f(r.nhan)} | màu sắc độ ${(r.mau * 100).toFixed(1)}%${out.length ? "  ← ngoài dải: " + out.join(", ") : ""}`); await p.close()
}) }
await b.close(); process.exit(enforce && bad ? 1 : 0)
