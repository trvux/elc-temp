// CI: các lỗi UX ngoài kích thước/overflow. Dùng: node scripts/audit-ux.mjs http://localhost:3199 / /admin
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, retry, warm } from "./browser.mjs"
const [base, ...paths] = process.argv.slice(2); const exe = CHROME
const Z = [0, 10, 20, 40, 50, 55, 58, 60]  // thang z-index (tokens/globals.css)
const browser = await puppeteer.launch({ executablePath: exe, headless: true, userDataDir: profile("ux-profile"), args: launchArgs })
await warm(browser, base + (paths[0] || "/"))
let bad = 0; const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const report = (p, name, issues) => { bad += issues.length; console.log(`${p} ${name}: ${issues.length ? "LỖI\n  - " + issues.join("\n  - ") : "sạch"}`) }

for (const p of paths.length ? paths : ["/"]) { await retry(p, async () => {
  // 1) điện thoại: CLS, viewport meta, cỡ chữ ô nhập (iOS tự zoom nếu <16px), tabindex, z-index
  let page = await browser.newPage(); await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
  await page.evaluateOnNewDocument(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value }).observe({ type: "layout-shift", buffered: true }) })
  await page.goto(base + p, { waitUntil: "networkidle0" }); await sleep(1200)
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)) } scrollTo(0, 0) }); await sleep(500)
  const a = await page.evaluate((Z) => {
    const out = []; const vis = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== "hidden" && s.display !== "none" && !e.closest("[aria-hidden=true]") }
    const cls = +window.__cls.toFixed(3); if (cls >= 0.1) out.push(`CLS ${cls} (cần < 0,1): nội dung nhảy khi tải`)
    const mv = document.querySelector('meta[name=viewport]')?.content || ""; if (!/width=device-width/.test(mv)) out.push("thiếu meta viewport width=device-width"); if (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/.test(mv)) out.push("meta viewport chặn zoom (user-scalable=no / maximum-scale=1): vi phạm trợ năng")
    const small = [...document.querySelectorAll("input:not([type=checkbox]):not([type=radio]):not([type=hidden]),select,textarea")].filter(vis).filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16); if (small.length) out.push(`${small.length} ô nhập có cỡ chữ < 16px trên điện thoại (iOS tự zoom trang khi bấm vào)`)
    const tb = [...document.querySelectorAll("[tabindex]")].filter((e) => +e.getAttribute("tabindex") > 0); if (tb.length) out.push(`${tb.length} phần tử có tabindex > 0 (phá thứ tự bàn phím)`)
    const zs = new Set(); document.querySelectorAll("body *").forEach((e) => { const s = getComputedStyle(e); if (s.position !== "static" && s.zIndex !== "auto") { const z = +s.zIndex; if (!Z.includes(z)) zs.add(z) } }); if (zs.size) out.push(`z-index ngoài thang [${Z}]: ${[...zs].join(", ")}`)
    return out }, Z); report(p, "điện thoại", a); await page.close()

  // 2) bàn phím: mọi điểm dừng có dấu focus nhìn thấy, không kẹt
  page = await browser.newPage(); await page.setViewport({ width: 1440, height: 900 }); await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]); await page.goto(base + p, { waitUntil: "networkidle0" }); await sleep(800)
  const issues = []; let stops = 0, cut = true
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press("Tab"); await sleep(250) /* vòng focus có transition 150ms: đo ngay sẽ thấy 0 */; const r = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body || e.tagName === "NEXTJS-PORTAL") return null; const s = getComputedStyle(e), b = e.getBoundingClientRect(); window.__seen ??= new WeakSet(); const dup = window.__seen.has(e); window.__seen.add(e)
      /* vòng focus thật: outline có độ rộng VÀ màu không trong suốt, hoặc bóng dạng vòng (0 0 0 Npx), không phải bóng tĩnh có độ mờ (shadow-float) */
      const clear = /^(transparent|rgba\(\s*\d+,\s*\d+,\s*\d+,\s*0\s*\))$/.test(s.outlineColor) || /\/ 0\)$/.test(s.outlineColor)
      const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0 && !clear) || /(^|, )[^,]*\b0px 0px 0px [1-9]/.test(s.boxShadow) || !!e.closest("label")?.matches(":has(:focus-visible)"); return { dup, id: (e.tagName + " " + (e.getAttribute("aria-label") || e.textContent || e.name || "").trim().slice(0, 24)), ring, inView: b.bottom > 0 && b.top < innerHeight && b.width > 0, skip: e.matches("input[type=radio]") } })
    if (!r) { cut = false; break } if (r.dup) { cut = false; break } stops++
    if (!r.ring) issues.push(`không thấy dấu focus: ${r.id}`); if (!r.inView) issues.push(`phần tử nhận focus nằm ngoài khung nhìn: ${r.id}`)
  }
  if (cut && stops >= 60) issues.push("vòng Tab bị cắt ở 60 điểm dừng: các điểm sau chưa được kiểm focus")
  if (stops === 0) issues.push("không có điểm dừng bàn phím nào"); report(p, `bàn phím (${stops} điểm dừng)`, [...new Set(issues)])

  // 3) chuyển động giảm: không còn hoạt ảnh đang chạy
  // chỉ tính chuyển động thật: CSS animation, hoặc transition của transform/translate/scale/rotate. Đổi màu và vòng focus không tính.
  const run = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && (a.animationName || /transform|translate|scale|rotate/.test(a.transitionProperty || ""))).map((a) => a.animationName || a.transitionProperty))
  report(p, "giảm chuyển động", run.length ? [`${run.length} hoạt ảnh vẫn chạy khi bật prefers-reduced-motion: ${[...new Set(run)].slice(0, 4).join(", ")}`] : []); await page.close()

  // 4) phóng chữ 200% (WCAG 1.4.4/1.4.10): không cuộn ngang
  page = await browser.newPage(); await page.setViewport({ width: 390, height: 844 }); await page.goto(base + p, { waitUntil: "networkidle0" }); await page.evaluate(() => { document.documentElement.style.fontSize = "200%" }); await sleep(500)
  const z = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth })); report(p, "chữ phóng 200%", z.sw > z.iw + 1 ? [`cuộn ngang: ${z.sw} > ${z.iw}`] : []); await page.close()

  // 5) neo trang không bị thanh dính che
  page = await browser.newPage(); await page.setViewport({ width: 1440, height: 900 }); await page.goto(base + p, { waitUntil: "networkidle0" }); await sleep(600)
  const an = await page.evaluate(async () => {
    const inScroller = (e) => { for (let p = e.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) { if (/(auto|scroll|hidden|clip)/.test(getComputedStyle(p).overflowY + getComputedStyle(p).overflowX)) return true } return false }
    const stick = [...document.querySelectorAll("body *")].filter((e) => { if (inScroller(e)) return false; const s = getComputedStyle(e); return (s.position === "fixed" || s.position === "sticky") && parseFloat(s.top) <= 1 && e.getBoundingClientRect().width > innerWidth * .5 && e.getBoundingClientRect().height < 200 }); const h = stick.reduce((m, e) => Math.max(m, e.getBoundingClientRect().height), 0)
    if (!h) return { h: 0, bad: [] }; const bad = []
    for (const a of [...document.querySelectorAll('a[href^="#"]')].filter((a) => a.getAttribute("href").length > 1)) { const t = document.querySelector(a.getAttribute("href")); if (!t) { bad.push(`${a.getAttribute("href")}: không có đích`); continue } t.scrollIntoView(); await new Promise((r) => setTimeout(r, 120)); if (t.getBoundingClientRect().top < h - 2) bad.push(`${a.getAttribute("href")}: bị thanh dính cao ${Math.round(h)}px che (thiếu scroll-margin-top / scroll-padding-top)`) }
    return { h, bad } })
  report(p, `neo trang (thanh dính ${Math.round(an.h)}px)`, an.bad); await page.close()
}) }
await browser.close(); process.exit(bad ? 1 : 0)
