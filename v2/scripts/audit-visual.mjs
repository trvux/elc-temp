// CI: "nhìn được" ở mức đo được. Các chốt chặn khác đo ngữ nghĩa, bố cục, tương phản chữ; không cái nào biết một bề mặt NỔI có tách khỏi nền hay không,
// hay hộp thoại/sheet có góc bo hay không (lỗi thật đã lọt: header kính mờ trắng trên nền trắng không thấy viền, sheet vuông góc, vạch sáng chói ở nền tối).
// Dùng: node scripts/audit-visual.mjs http://localhost:3299 /mau/khung   (cả sáng và tối; máy tính 1280 và điện thoại 390)
// Kiểm (ADR-0012, rules/interaction-motion.md mục 2–3): (1) header `[data-site-header]` là THANH TRÀN NGANG: rộng bằng khung nhìn, không bo góc, có đường chân nhìn thấy
// (vắt qua cạnh dưới lệch >= 5/255); (2) menu điện thoại mở (`[data-mobile-menu]`): phủ toàn màn hình, nền đặc che trang, nút đóng nằm ĐÚNG chỗ nút mở (lệch <= 2px);
// sheet khác (`[data-slot=sheet-content]`) nếu có: góc quay vào trang phải bo và tách khỏi lớp phủ; (3) bảng menu lớn mở (`[data-slot=navigation-menu-content]`): có bo góc và tách khỏi nền.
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
  // trang có hero: header ẩn ở màn đầu theo thiết kế; cuộn qua hero `[data-hero-section]` cho header trượt xuống rồi mới đo
  const heroTop = await page.evaluate(() => { const h = document.querySelector("[data-site-header][data-hero]"); return h && document.querySelector("[data-hero-section]") ? h.getBoundingClientRect().bottom : null })
  if (heroTop !== null) {
    if (heroTop > 1) issues.push("trang có hero: header phải ẩn ở màn đầu (đang hiện)")
    await page.evaluate(() => { const s = document.querySelector("[data-hero-section]"); scrollTo(0, s.getBoundingClientRect().bottom + scrollY + 40) }); await sleep(600)
    const shown = await page.evaluate(() => { const h = document.querySelector("[data-site-header]"); return h.hasAttribute("data-shown") && h.getBoundingClientRect().y >= -1 })
    if (!shown) issues.push("trang có hero: cuộn qua hero mà header không trượt xuống (thiếu data-shown hoặc còn nằm ngoài khung nhìn)")
  }
  // (1) header: thanh tràn ngang, không bo, có đường chân
  const h = await page.evaluate(() => { const e = document.querySelector("[data-site-header]"); if (!e) return null; const r = e.getBoundingClientRect(), s = getComputedStyle(e); return { x: r.x, y: r.y, w: r.width, h: r.height, vw: document.body.getBoundingClientRect().width, /* rộng của trang, không tính thanh cuộn cổ điển (Linux/Windows: 15px) */ tl: parseFloat(s.borderTopLeftRadius), br: parseFloat(s.borderBottomRightRadius) } })
  if (h) {
    if (h.x > 1 || h.w < h.vw - 1) issues.push(`header không tràn ngang (x=${h.x}, rộng ${h.w}/${h.vw}px): phải là thanh tràn ngang`)
    if (h.tl > 0 || h.br > 0) issues.push("header bo góc: thanh tràn ngang không bo")
    const e = await edgeVisible(page, h.x + h.w / 2, h.y + h.h, 0, 1)
    if (e.m < MIN_DIFF) issues.push(`header không có đường chân (qua cạnh dưới chỉ lệch ${e.m}/255 < ${MIN_DIFF}; ${e.c})`)
  }
  // (2) menu điện thoại toàn màn hình
  if (vp.isMobile) {
    const t = await page.evaluate(() => { const e = document.querySelector("[data-mobile-menu-trigger]"); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y } })
    if (!t && h) issues.push("điện thoại: header không có nút mở menu [data-mobile-menu-trigger]")
    if (t) {
      await page.evaluate(() => document.querySelector("[data-mobile-menu-trigger]").click()); await sleep(800)
      const m = await page.evaluate(() => { const e = document.querySelector("[data-mobile-menu]"); if (!e) return null; const r = e.getBoundingClientRect(), x = e.querySelector("[data-mobile-menu-close]")?.getBoundingClientRect(); return { w: r.width, h: r.height, x: r.x, y: r.y, vw: innerWidth, vh: innerHeight, close: x ? { x: x.x, y: x.y } : null } })
      if (!m) issues.push("bấm nút mở menu mà không thấy [data-mobile-menu]")
      else {
        if (m.x > 1 || m.y > 1 || m.w < m.vw - 1 || m.h < m.vh - 1) issues.push(`menu điện thoại không phủ toàn màn hình (${m.w}x${m.h} tại ${m.x},${m.y}; khung ${m.vw}x${m.vh})`)
        if (!m.close) issues.push("menu điện thoại thiếu nút đóng [data-mobile-menu-close]")
        else if (Math.abs(m.close.x - t.x) > 2 || Math.abs(m.close.y - t.y) > 2) issues.push(`nút đóng lệch chỗ nút mở (${m.close.x},${m.close.y} so với ${t.x},${t.y}): nút ☰ phải thành X tại chỗ`)
        // nền đặc: tại giữa màn, trước khi gặp phần tử ngoài menu phải có một lớp của menu với nền alpha = 1 (che hẳn trang phía sau)
        const solid = await page.evaluate(() => { const menu = document.querySelector("[data-mobile-menu]"); for (const e of document.elementsFromPoint(innerWidth / 2, innerHeight / 2)) { if (!menu.contains(e)) return false; const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g); if (m && (m.length < 4 || +m[3] === 1)) return true } return false })
        if (!solid) issues.push("menu điện thoại không có nền trang đặc (trang phía sau lộ ra giữa màn)")
      }
    }
    const s = await page.evaluate(() => { const e = document.querySelector("[data-slot=sheet-content]"); if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width) return null; const c = getComputedStyle(e), side = e.getAttribute("data-side"); const rad = { right: [c.borderTopLeftRadius, c.borderBottomLeftRadius], left: [c.borderTopRightRadius, c.borderBottomRightRadius], top: [c.borderBottomLeftRadius, c.borderBottomRightRadius], bottom: [c.borderTopLeftRadius, c.borderTopRightRadius] }[side] || [0, 0]; return { x: r.x, y: r.y, w: r.width, h: r.height, side, rad: rad.map(parseFloat) } })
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
