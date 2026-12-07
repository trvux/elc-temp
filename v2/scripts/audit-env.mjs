// CI: luật ổn định UI theo MÔI TRƯỜNG người dùng (ADR-0008 mục 6, GAPS "ADR-0008 xem lại"). Dùng: node scripts/audit-env.mjs http://localhost:3299 / /mau
// Mỗi mục in "sạch" hoặc "LỖI" kèm lý do. Chạy được trên mọi URL (cả file://), nên selftest thử hai chiều bằng fixture.
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, retry, warm } from "./browser.mjs"
const [base, ...paths] = process.argv.slice(2)
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile("env-profile"), args: launchArgs })
await warm(browser, base + (paths[0] || "/"))
const titles = new Map()
let bad = 0; const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const report = (p, name, issues) => { bad += issues.length; console.log(`${p} ${name}: ${issues.length ? "LỖI\n  - " + issues.join("\n  - ") : "sạch"}`) }
const open = async (p, vp, media = {}) => { const page = await browser.newPage(); await page.setViewport(vp); if (media.type) await page.emulateMediaType(media.type); if (media.features) await page.emulateMediaFeatures(media.features); await page.goto(base + p, { waitUntil: "networkidle0" }); await sleep(500); return page }
const hscroll = (page) => page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 ? [`cuộn ngang: ${document.documentElement.scrollWidth} > ${innerWidth}`] : [])
const fixedBars = (page) => page.evaluate(() => [...document.querySelectorAll("body *")].filter((e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return (s.position === "fixed" || s.position === "sticky") && s.display !== "none" && s.visibility !== "hidden" && r.width > 0 && r.height > 0 && !e.matches(".sr-only,.sr-only *") && !e.closest("nextjs-portal") }).map((e) => ({ tag: e.tagName, h: Math.round(e.getBoundingClientRect().height) })))

for (const p of paths.length ? paths : ["/"]) { await retry(p, async () => {
  // 1) tương phản cao (forced-colors): dấu focus phải là OUTLINE (box-shadow bị bỏ trong chế độ này)
  let page = await open(p, { width: 1280, height: 800 }, { features: [{ name: "forced-colors", value: "active" }] }); let issues = []
  for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); const r = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body || e.tagName === "NEXTJS-PORTAL") return null; const s = getComputedStyle(e); return { id: e.tagName + " " + (e.getAttribute("aria-label") || e.textContent || e.name || "").trim().slice(0, 24), ok: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0, radio: e.matches("input[type=radio],input[type=checkbox]") } }); if (!r) break; if (!r.ok && !r.radio) issues.push(`tương phản cao: không có outline khi focus: ${r.id}`) }
  report(p, "tương phản cao (forced-colors)", [...new Set(issues)]); await page.close()

  // 1b) focus không bị thanh dính/cố định che (WCAG 2.4.11): Tab xuôi rồi Shift+Tab ngược (ngược mới đưa phần tử lên mép trên, sát thanh dính)
  for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 600, isMobile: true, hasTouch: true }]) {
    page = await open(p, vp); const hid = new Set()
    const probe = async () => { await sleep(60); const r = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body || e.tagName === "NEXTJS-PORTAL") return null; const b = e.getBoundingClientRect(); if (b.width === 0 || b.height === 0) return { ok: true }; const t = document.elementFromPoint(Math.min(Math.max(b.x + b.width / 2, 1), innerWidth - 1), Math.min(Math.max(b.y + Math.min(b.height / 2, 12), 1), innerHeight - 1)); return { ok: !!t && (e === t || e.contains(t) || t.contains(e) || !!e.closest("label")?.contains(t)), id: e.tagName + " " + (e.getAttribute("aria-label") || e.textContent || e.name || "").trim().slice(0, 24) } }); if (r && !r.ok) hid.add(r.id) }
    for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); await probe() }
    for (let i = 0; i < 40; i++) { await page.keyboard.down("Shift"); await page.keyboard.press("Tab"); await page.keyboard.up("Shift"); await probe() }
    report(p, `focus không bị thanh dính che (${vp.width}px)`, [...hid].map((x) => `focus bị che bởi thanh dính/cố định: ${x}`)); await page.close()
  }

  // 1c) phóng 400% (WCAG 1.4.10 reflow): cửa sổ 320x256 không cuộn ngang (bảng và code được cuộn riêng trong khung)
  page = await open(p, { width: 320, height: 256 }); report(p, "phóng 400% (320x256)", await hscroll(page)); await page.close()

  // 2) in: không cuộn ngang, không còn thanh cố định/dính
  page = await open(p, { width: 794, height: 1123 }, { type: "print" })
  const bars = await fixedBars(page); report(p, "in", [...await hscroll(page), ...(bars.length ? [`in: ${bars.length} phần tử cố định/dính còn hiện (header, thanh dưới...): ẩn bằng @media print`] : [])]); await page.close()

  // 3) điện thoại nằm ngang 844x390: không cuộn ngang, thanh dính không chiếm quá 30% chiều cao
  page = await open(p, { width: 844, height: 390, isMobile: true, hasTouch: true })
  const bars2 = await fixedBars(page), sum = bars2.reduce((a, b) => a + b.h, 0)
  report(p, "điện thoại nằm ngang", [...await hscroll(page), ...(sum > 390 * 0.3 ? [`thanh cố định/dính chiếm ${sum}px trên 390px chiều cao (quá 30%)`] : [])]); await page.close()

  // 4) bàn phím ảo che ô nhập: cửa sổ thấp (320px), ô nhập khi focus phải thấy được và không bị che
  page = await open(p, { width: 390, height: 320, isMobile: true, hasTouch: true })
  const kb = await page.evaluate(async () => { const els = [...document.querySelectorAll("input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([disabled]), textarea")].filter((e) => e.getBoundingClientRect().width > 0); if (!els.length) return { n: 0, bad: [] }; const bad = []; for (const e of els) { e.focus(); await new Promise((r) => setTimeout(r, 120)); const r = e.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, Math.min(Math.max(r.y + r.height / 2, 1), innerHeight - 1)); if (r.top < 0 || r.bottom > innerHeight || !(top === e || e.contains(top) || top?.closest("label")?.contains(e))) bad.push(`ô nhập "${e.name || e.id}" ${r.top < 0 || r.bottom > innerHeight ? "ngoài khung nhìn" : "bị che bởi " + top?.tagName} khi focus ở cửa sổ 320px`) } return { n: els.length, bad } })
  report(p, `bàn phím ảo (${kb.n} ô nhập)`, kb.bad); await page.close()

  // 5) khoảng cách chữ (WCAG 1.4.12), ellipsis không có cách xem đủ, ảnh hỏng, chống gửi hai lần
  page = await open(p, { width: 390, height: 844 })
  await page.addStyleTag({ content: "*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}" }); await sleep(300)
  const ts = await page.evaluate(() => { const out = []; const clipped = (e) => /(hidden|clip)/.test(getComputedStyle(e).overflowY); for (const e of document.querySelectorAll("body *")) { if (!clipped(e) || !e.textContent.trim() || e.matches(".sr-only,.sr-only *")) continue; if (getComputedStyle(e).textOverflow === "ellipsis") continue; if (e.scrollHeight > e.clientHeight + 2 && e.clientHeight > 0) out.push(`chữ bị cắt khi tăng khoảng cách chữ: <${e.tagName.toLowerCase()}> "${e.textContent.trim().slice(0, 30)}"`) } return out.slice(0, 6) })
  report(p, "khoảng cách chữ (WCAG 1.4.12)", [...await hscroll(page), ...ts]); await page.close()
  page = await open(p, { width: 390, height: 844 })
  const misc = await page.evaluate(() => { const out = []
    for (const e of document.querySelectorAll("body *")) { const s = getComputedStyle(e); if (s.textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1 && !(e.title || e.getAttribute("aria-label") || e.closest("[title]"))) out.push(`chữ bị cắt bằng ellipsis nhưng không có title/aria-label để xem đủ: "${e.textContent.trim().slice(0, 30)}"`) }
    for (const a of document.querySelectorAll('[data-error-summary] a[href^="#"]')) { const t = document.getElementById(a.getAttribute("href").slice(1)); if (!t) out.push(`tóm tắt lỗi: liên kết ${a.getAttribute("href")} không trỏ tới phần tử nào`); else if (!t.matches("input,select,textarea,button,[tabindex]")) out.push(`tóm tắt lỗi: ${a.getAttribute("href")} không phải ô nhập có thể focus`) }
    const PERSONAL = /(họ và tên|họ tên|tên của bạn|điện thoại|số điện thoại|sđt|email|địa chỉ)/i
    for (const i of document.querySelectorAll("input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]), textarea")) { const lab = i.labels?.[0]?.textContent || i.getAttribute("aria-label") || ""; if (i.type === "search" || /^\s*(tìm|nhập từ khóa|lọc)/i.test(lab) || i.hasAttribute("data-autocomplete-exempt")) continue; const need = i.type === "tel" || i.type === "email" || PERSONAL.test(lab) || /^(name|phone|tel|email|address|sdt)$/i.test(i.name || ""); if (need && !i.getAttribute("autocomplete") && !i.disabled && !i.readOnly) out.push(`ô nhập cá nhân "${lab.trim().slice(0, 24) || i.name}" thiếu autocomplete (WCAG 1.3.5: giúp điền nhanh trên điện thoại)`) }
    for (const e of document.querySelectorAll("button, a[href], [role=button]")) { if (e.closest(".sr-only") || getComputedStyle(e).display === "none") continue; const name = (e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.getAttribute("title") || [...e.childNodes].map((n) => n.textContent).join("").trim() || e.querySelector("img[alt]:not([alt=''])")?.alt || ""); if (!name.trim()) out.push("nút/liên kết chỉ có icon, không có nhãn (aria-label hoặc chữ ẩn sr-only)") }
    for (const i of document.querySelectorAll("img")) if (i.complete && i.naturalWidth === 0) out.push(`ảnh không tải được: ${(i.getAttribute("src") || "").slice(0, 60)}`)
    for (const b of document.querySelectorAll("button[type=submit],input[type=submit]")) if ((b.getAttribute("aria-busy") === "true" || /^Đang /.test(b.textContent.trim())) && !b.disabled) out.push(`nút đang xử lý nhưng chưa bị vô hiệu (gửi hai lần được): "${b.textContent.trim().slice(0, 30)}"`)
    return out })
  const ttl = await page.title(); if (!ttl.trim()) misc.push("trang không có <title>"); else { if (titles.has(ttl) && titles.get(ttl) !== p) misc.push(`tiêu đề trang trùng với ${titles.get(ttl)}: \"${ttl}\" (mỗi trang một tiêu đề riêng)`); else titles.set(ttl, p) }
  report(p, "ellipsis, ảnh hỏng, chống gửi hai lần, tự điền, nhãn nút, tiêu đề", misc)
  // vùng bấm < 44px (WCAG 2.5.5 AAA, khuyến nghị cảm ứng): CHỈ báo cáo, vì thang nút xs 32 / sm 40 là quyết định thiết kế
  const small = await page.evaluate(() => [...document.querySelectorAll("a[href],button,input:not([type=hidden]),select,textarea,[role=button]")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 44 || r.width < 44) && !e.closest("p,li,td,th") && !e.matches(".sr-only,.sr-only *") }).length)
  console.log(`${p} vùng bấm < 44px (chỉ báo cáo): ${small}`); await page.close()

  // 6) thời gian phản hồi khi bấm (INP): CPU chậm 4 lần, nút không phải gửi form, ngưỡng 200ms
  page = await browser.newPage(); await page.setViewport({ width: 390, height: 844, isMobile: true, hasTouch: true }); await page.goto(base + p, { waitUntil: "networkidle0" }); await sleep(500)
  const cdp = await page.createCDPSession(); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 })
  await page.evaluate(() => { window.__inp = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__inp = Math.max(window.__inp, e.duration) }).observe({ type: "event", durationThreshold: 16, buffered: true }) })
  const btns = await page.$$("button:not([type=submit]):not([disabled]):not([aria-haspopup]):not([role=combobox])"); let clicked = 0
  // Chạy 3 lượt và lấy lượt TỐT NHẤT: runner dùng chung hay giật (đo 208ms trên GitHub, 190ms cục bộ), còn lỗi thật (xử lý nặng) chậm ở MỌI lượt.
  const passes = []
  for (let k = 0; k < 3; k++) { await page.evaluate(() => { window.__inp = 0 }); clicked = 0
    for (const b of btns.slice(0, 6)) { try { await b.click({ delay: 10 }); clicked++; await sleep(120) } catch { /* nút ngoài khung hoặc bị che: bỏ qua */ } }
    passes.push(await page.evaluate(() => Math.round(window.__inp))); if (passes[k] <= 200) break }
  const inp = Math.min(...passes); report(p, `phản hồi khi bấm (INP, ${clicked} nút, CPU chậm 4x, tốt nhất ${inp}ms trong ${passes.length} lượt)`, inp > 200 ? [`INP ${inp}ms > 200ms ở cả ${passes.length} lượt`] : []); await page.close()
}) }
await browser.close(); process.exit(bad ? 1 : 0)
