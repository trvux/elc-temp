// CI: hộp thoại và lớp nổi. Dùng: node scripts/audit-dialog.mjs http://localhost:3299 /mau/lop-noi
// Kiểm: mở bằng nút `[aria-haspopup=dialog]`; focus vào trong; Tab không thoát ra ngoài; menu mở từ trong hộp thoại nằm TRÊN hộp thoại
// (thứ tự chồng lớp thật, đo bằng elementFromPoint); Esc đóng từng lớp và trả focus về nút đã mở.
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, retry, warm } from "./browser.mjs"
const args = process.argv.slice(2), requireMenu = args.includes("--require-menu"), mobile = args.includes("--mobile"), [base, ...paths] = args.filter((a) => !a.startsWith("--"))
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile("dlg-profile"), args: launchArgs })
await warm(browser, base + (paths[0] || "/"))
let bad = 0; const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const report = (p, name, issues) => { bad += issues.length; console.log(`${p} ${name}: ${issues.length ? "LỖI\n  - " + issues.join("\n  - ") : "sạch"}`) }

for (const p of paths.length ? paths : ["/"]) { await retry(p, async () => {
  const page = await browser.newPage(); await page.setViewport(mobile ? { width: 390, height: 800, isMobile: true, hasTouch: true } : { width: 1280, height: 800 }); await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  await page.goto(base + p, { waitUntil: "networkidle0" }); await sleep(500)
  // chỉ nút đang HIỂN THỊ ở cỡ màn này (nút md:hidden của điện thoại được kiểm ở lượt --mobile)
  const triggers = []; for (const h of await page.$$('[aria-haspopup="dialog"]')) if (await h.evaluate((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" })) triggers.push(h)
  const issues = []
  if (!triggers.length) { report(p, "hộp thoại", ["không có nút nào mở hộp thoại ([aria-haspopup=dialog]) để kiểm: trang mẫu phải có"]); await page.close(); return }
  let menuSeen = false
  const label = (h) => h.evaluate((e) => (e.textContent || "").trim().slice(0, 24))
  for (const t of triggers) {
    const name = await label(t)
    await t.evaluate((e) => { window.__trigger = e }); await t.click(); await sleep(500)
    const open = await page.evaluate(() => { const d = document.querySelector('[role="dialog"],[role="alertdialog"]'); return !!d && d.getBoundingClientRect().width > 0 })
    if (!open) { issues.push(`"${name}": bấm xong mà không thấy hộp thoại`); continue }
    // focus ở trong, và Tab không thoát ra ngoài (14 lần)
    const inside = () => page.evaluate(() => { const d = document.querySelector('[role="dialog"],[role="alertdialog"]'); return !!d && d.contains(document.activeElement) })
    if (!(await inside())) issues.push(`"${name}": mở hộp thoại nhưng focus chưa vào trong`)
    const risky = await page.evaluate(() => { const d = document.querySelector('[role="alertdialog"]'); const a = document.activeElement; return !!d && d.contains(a) && /(^|\s)(?:bg|text)-destructive(?:\/\d+)?(\s|$)/.test(a.className || "") })
    if (risky) issues.push(`"${name}": hộp xác nhận nguy hiểm mở ra mà focus rơi đúng vào nút nguy hiểm (phải rơi vào nút an toàn: Giữ lại/Huỷ)`)
    for (let i = 0; i < 14; i++) { await page.keyboard.press("Tab"); await sleep(80) /* thư viện chuyển qua phần tử gác focus rồi đưa về: đợi nó ổn định */; if (!(await inside())) { issues.push(`"${name}": Tab đi ra ngoài hộp thoại (không bẫy focus) ở lần ${i + 1}`); break } }
    // lớp nổi mở từ trong hộp thoại phải nằm trên hộp thoại
    const sub = await page.$('[role="dialog"] [aria-haspopup="menu"], [role="dialog"] [role="combobox"], [role="dialog"] [aria-haspopup="listbox"], [role="alertdialog"] [aria-haspopup="menu"]')
    if (sub) {
      menuSeen = true
      await sub.click(); await sleep(400)
      const z = await page.evaluate(() => {
        const m = document.querySelector('[role="menu"],[role="listbox"]'), d = document.querySelector('[role="dialog"],[role="alertdialog"]'); if (!m || !d) return { none: true }
        // z-index THẬT của lớp: tổ tiên gần nhất (kể cả chính nó) có position khác static và z-index khác auto. Portal luôn nằm sau trong DOM nên chỉ so thứ tự DOM thì z-50 cũng "thắng": phải so số.
        const zOf = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const s = getComputedStyle(x); if (s.position !== "static" && s.zIndex !== "auto") return +s.zIndex } return 0 }
        const r = m.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(r.height / 2, 20))
        return { onTop: !!top && m.contains(top), zm: zOf(m), zd: zOf(d) } })
      if (z.none) issues.push(`"${name}": bấm nút menu trong hộp thoại mà menu không mở`)
      else {
        if (!z.onTop) issues.push(`"${name}": menu mở từ trong hộp thoại bị hộp thoại che (sai tầng z-index: menu phải dùng z-popover)`)
        else if (z.zm <= z.zd) issues.push(`"${name}": tầng z-index của menu (${z.zm}) không lớn hơn hộp thoại (${z.zd}): menu mở từ trong hộp thoại phải dùng z-popover`)
      }
      await page.keyboard.press("Escape"); await sleep(300)
      const stillDialog = await page.evaluate(() => (() => { const d = document.querySelector('[role="dialog"],[role="alertdialog"]'); return !!d && d.getBoundingClientRect().width > 0 })())
      if (!stillDialog) issues.push(`"${name}": Esc lần 1 phải đóng menu trước, chưa đóng hộp thoại`)
    }
    // Esc đóng hộp thoại và trả focus về nút đã mở
    for (let i = 0; i < 2; i++) { const still = await page.evaluate(() => (() => { const d = document.querySelector('[role="dialog"],[role="alertdialog"]'); return !!d && d.getBoundingClientRect().width > 0 })()); if (!still) break; await page.keyboard.press("Escape"); await sleep(400) }
    const closed = await page.evaluate(() => !(() => { const d = document.querySelector('[role="dialog"],[role="alertdialog"]'); return !!d && d.getBoundingClientRect().width > 0 })())
    if (!closed) { issues.push(`"${name}": Esc không đóng được hộp thoại`); continue }
    const back = await page.evaluate(() => document.activeElement === window.__trigger)
    if (!back) issues.push(`"${name}": đóng hộp thoại xong focus không trả về nút đã mở`)
  }
  if (requireMenu && !menuSeen) issues.push("trang này bắt buộc có ít nhất một hộp thoại chứa menu/select để kiểm tầng z-index (--require-menu), mà không thấy cái nào")
  const tt = await page.$("[data-audit-toast]")
  if (tt) { await tt.evaluate((e) => e.click()); await sleep(700)
    const r = await page.evaluate(() => { const bar = document.querySelector("[data-sonner-toaster]"), t = document.querySelector("[data-sonner-toast]"); if (!bar || !t) return { none: true }; const b = t.getBoundingClientRect(); const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return { z: +getComputedStyle(bar).zIndex, onTop: !!top && bar.contains(top), vis: b.width > 0 } })
    if (r.none || !r.vis) issues.push("bấm nút toast mà không thấy thông báo nổi")
    else { if (r.z !== 60) issues.push(`toast có z-index ${r.z}, phải là 60 (z-toast)`); if (!r.onTop) issues.push("toast bị lớp khác che") } }
  report(p, `hộp thoại và lớp nổi (${triggers.length} hộp thoại)`, issues); await page.close()
}) }
await browser.close(); process.exit(bad ? 1 : 0)
