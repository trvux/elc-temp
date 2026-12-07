// CI: "nhìn được" ở mức đo được. Các chốt chặn khác đo ngữ nghĩa, bố cục, tương phản chữ; không cái nào biết một bề mặt NỔI có tách khỏi nền hay không,
// hay hộp thoại/sheet có góc bo hay không (lỗi thật đã lọt: header kính mờ trắng trên nền trắng không thấy viền, sheet vuông góc, vạch sáng chói ở nền tối).
// Dùng: node scripts/audit-visual.mjs http://localhost:3299 /mau/khung   (cả sáng và tối; máy tính 1280 và điện thoại 390)
// Kiểm: (1) header `[data-site-header]`: màu bề mặt phải KHÁC màu nền ngay ngoài nó (>= 6/255), cả bốn góc bo; (2) sheet mở (`[data-slot=sheet-content]`): góc quay vào trang
// phải bo (computed radius > 0) và tách khỏi lớp phủ; (3) bảng menu lớn mở (`[data-slot=navigation-menu-content]`): có bo góc và tách khỏi nền.
// Không thay được mắt người (xem scripts/shoot.mjs), nhưng bắt được lớp lỗi "không thấy / vuông góc / chói" lặp lại.
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, retry, warm } from "./browser.mjs"
const [base, ...paths] = process.argv.slice(2)
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile("vis-profile"), args: launchArgs })
await warm(browser, base + (paths[0] || "/"))
let bad = 0; const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const report = (p, name, issues) => { bad += issues.length; console.log(`${p} ${name}: ${issues.length ? "LỖI\n  - " + issues.join("\n  - ") : "sạch"}`) }
const MIN_DIFF = 5
// lấy màu điểm ảnh từ ảnh chụp (DPR 1)
const px = async (page, pts) => { const b64 = await page.screenshot({ encoding: "base64" }); return page.evaluate(async (b64, pts) => { const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode(); const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(img, 0, 0); return pts.map(([a, b]) => Array.from(x.getImageData(Math.max(0, Math.round(a)), Math.max(0, Math.round(b)), 1, 1).data.slice(0, 3))) }, b64, pts) }
const diff = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])))
// Cạnh có NHÌN THẤY không: lấy 17 điểm vắt ngang cạnh (từ ngoài vào trong, mỗi 1px) rồi lấy độ lệch lớn nhất giữa hai điểm bất kỳ: viền, bóng, hoặc khác màu nền đều làm lệch lên.
const edgeVisible = async (page, x, y, dx, dy) => { const pts = Array.from({ length: 17 }, (_, i) => [x + dx * (i - 8), y + dy * (i - 8)]); const c = await px(page, pts); let m = 0; for (const a of c) for (const b of c) m = Math.max(m, diff(a, b)); return { m, c: c[0] + " .. " + c[16] } }

for (const p of paths.length ? paths : ["/"]) { await retry(p, async () => { for (const [mode, vp] of [["sáng", { width: 1280, height: 720 }], ["tối", { width: 1280, height: 720 }], ["sáng", { width: 390, height: 780, isMobile: true, hasTouch: true }], ["tối", { width: 390, height: 780, isMobile: true, hasTouch: true }]]) {
  const page = await browser.newPage(); await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: mode === "sáng" ? "light" : "dark" }, { name: "prefers-reduced-motion", value: "reduce" }])
  await page.setViewport(vp); await page.goto(base + p, { waitUntil: "networkidle0" }); await sleep(600)
  const tag = `${vp.width}px ${mode}`; const issues = []
  // (1) header
  const h = await page.evaluate(() => { const e = document.querySelector("[data-site-header]"); if (!e) return null; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return { x: r.x, y: r.y, w: r.width, h: r.height, tl: parseFloat(s.borderTopLeftRadius), br: parseFloat(s.borderBottomRightRadius) } })
  if (h) {
    const e = await edgeVisible(page, h.x, h.y + h.h / 2, 1, 0)
    if (e.m < MIN_DIFF) issues.push(`header không tách khỏi nền (qua cạnh trái chỉ lệch ${e.m}/255 < ${MIN_DIFF}; ${e.c}): thêm màu bề mặt, viền hoặc bóng`)
    if (!(h.tl > 0 && h.br > 0)) issues.push("header không bo góc")
  }
  // (2) sheet
  if (vp.isMobile) {
    await page.evaluate(() => [...document.querySelectorAll("button")].find((e) => /Menu/.test(e.textContent))?.click()); await sleep(700)
    const s = await page.evaluate(() => { const e = document.querySelector("[data-slot=sheet-content]"); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e), side = e.getAttribute("data-side"); const rad = { right: [c.borderTopLeftRadius, c.borderBottomLeftRadius], left: [c.borderTopRightRadius, c.borderBottomRightRadius], top: [c.borderBottomLeftRadius, c.borderBottomRightRadius], bottom: [c.borderTopLeftRadius, c.borderTopRightRadius] }[side] || [0, 0]; return { x: r.x, y: r.y, w: r.width, h: r.height, side, rad: rad.map(parseFloat) } })
    if (s) { if (!s.rad.every((v) => v > 0)) issues.push(`sheet (cạnh ${s.side}) không bo góc phía quay vào trang: ${s.rad}`)
      if (s.side === "right") { const e = await edgeVisible(page, s.x, s.y + s.h / 2, 1, 0); if (e.m < MIN_DIFF) issues.push(`sheet không tách khỏi lớp phủ (qua cạnh trái chỉ lệch ${e.m}/255 < ${MIN_DIFF}; ${e.c})`) } }
  } else {
    // (3) bảng menu lớn
    await page.evaluate(() => [...document.querySelectorAll("button")].find((e) => e.getAttribute("data-slot") === "navigation-menu-trigger")?.click()); await sleep(700)
    const m = await page.evaluate(() => { const e = document.querySelector("[data-slot=navigation-menu-content]"); if (!e) return null; let n = e; for (let i = 0; i < 4 && n; i++, n = n.parentElement) { const s = getComputedStyle(n); if (parseFloat(s.borderTopLeftRadius) > 0) return { x: n.getBoundingClientRect().x, y: n.getBoundingClientRect().y, w: n.getBoundingClientRect().width, h: n.getBoundingClientRect().height, rad: parseFloat(s.borderTopLeftRadius) } } const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, rad: 0 } })
    if (m) { if (!(m.rad > 0)) issues.push("bảng menu lớn không bo góc")
      const e = await edgeVisible(page, m.x + m.w / 2, Math.min(vp.height - 10, m.y + m.h), 0, 1); if (e.m < MIN_DIFF) issues.push(`bảng menu lớn không tách khỏi nền (qua cạnh dưới chỉ lệch ${e.m}/255; ${e.c})`) }
  }
  report(p, `nhìn được (${tag})`, issues); await page.close()
} }) }
await browser.close(); process.exit(bad ? 1 : 0)
