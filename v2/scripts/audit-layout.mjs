// CI: toàn vẹn bố cục (ADR-0008, issue #138). Bắt các ca chủ dự án nêu: MỘT khối rộng hơn khối cùng cấp làm khối đó tràn ra ngoài (hoặc ép cả trang co lại để xem đủ),
// tab/bảng bị kéo khỏi vị trí khi cuộn dọc kèm ngang, vùng cuộn lồng nhau, cuộn ngang trong khối kéo cả trang (scroll chaining).
// Dùng: node scripts/audit-layout.mjs http://localhost:3299 / /mau /mau/du-lieu
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, retry, warm } from "./browser.mjs"
const [base, ...paths] = process.argv.slice(2)
const WIDTHS = (process.env.AUDIT_WIDTHS || "320,390,820,1440").split(",").map(Number)
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile("layout-profile"), args: launchArgs })
await warm(browser, base + (paths[0] || "/"))
let bad = 0; const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const report = (p, name, issues) => { bad += issues.length; console.log(`${p} ${name}: ${issues.length ? "LỖI\n  - " + issues.join("\n  - ") : "sạch"}`) }

for (const p of paths.length ? paths : ["/"]) { await retry(p, async () => { for (const w of WIDTHS) {
  const page = await browser.newPage(); await page.setViewport({ width: w, height: 800 }); await page.goto(base + p, { waitUntil: "networkidle0" }); await sleep(700)
  const res = await page.evaluate(async () => {
    const out = []; const tag = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/).slice(0, 2).join(".") : "")
    const skip = (e) => e.matches(".sr-only,.sr-only *,nextjs-portal,nextjs-portal *,script,style") || ["absolute", "fixed"].includes(getComputedStyle(e).position)
    const clippedByAncestor = (e) => { for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) { if (a !== document.body && getComputedStyle(a).overflowX !== "visible") return true } return false }
    const contentBox = (a) => { const r = a.getBoundingClientRect(), s = getComputedStyle(a); return { l: r.left + parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth), r: r.right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth) } }

    // 1) khối tràn ra ngoài khung cha (cha không cắt cũng không cuộn): đây là ca "một khối rộng hơn làm tràn"
    const leaks = new Set()
    for (const e of document.querySelectorAll("main *, body > *:not(script)")) {
      if (skip(e) || clippedByAncestor(e)) continue; const s = getComputedStyle(e), par = e.parentElement
      if (!par || s.display === "inline" || s.display === "contents" || s.display === "none") continue
      let pb = par; while (pb && ["inline", "contents"].includes(getComputedStyle(pb).display)) pb = pb.parentElement; if (!pb) continue; const ps = getComputedStyle(pb); if (ps.overflowX !== "visible") continue
      if (s.transform !== "none" || parseFloat(s.marginLeft) < 0 || parseFloat(s.marginRight) < 0 || (s.position === "relative" && (s.left !== "auto" || s.right !== "auto"))) continue  /* cố ý lệch: slide-in, full-bleed, dịch bằng left/right */
      const r = e.getBoundingClientRect(); if (r.width === 0 || r.height === 0) continue; const cb = contentBox(pb)
      if (r.right > cb.r + 1.5 || r.left < cb.l - 1.5) leaks.add(`tràn khỏi khung cha: <${tag(e)}> rộng ${Math.round(r.width)}px, mép ${Math.round(r.left)}..${Math.round(r.right)} so với khung ${Math.round(cb.l)}..${Math.round(cb.r)} của <${tag(pb)}>`)
    }
    out.push(...[...leaks].slice(0, 6))

    // 2) khung cắt (overflow hidden/clip) làm mất nội dung theo chiều ngang
    for (const e of document.querySelectorAll("main *")) { if (skip(e)) continue; const s = getComputedStyle(e); if (!/(hidden|clip)/.test(s.overflowX) || s.textOverflow === "ellipsis") continue; if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && (e.textContent.trim() || e.querySelector("img,svg,canvas,video,table,iframe"))) out.push(`khung cắt mất nội dung ngang: <${tag(e)}> cần ${e.scrollWidth}px, khung ${e.clientWidth}px`) }

    // 3) các khối cùng cấp trong <main> phải rộng bằng nhau (khối nào lệch thì bị tràn hoặc làm cả trang co lại)
    const main = document.querySelector("main"); if (main) { const kids = [...main.children].filter((k) => !skip(k) && k.getBoundingClientRect().height > 0 && /^(SECTION|ARTICLE|ASIDE|DIV|HEADER|FOOTER|NAV|FORM|UL|OL|DETAILS|FIGURE)$/.test(k.tagName) && ["block", "flex", "grid", "flow-root"].includes(getComputedStyle(k).display) && getComputedStyle(k).maxWidth === "none" && parseFloat(getComputedStyle(k).marginLeft) >= 0 && parseFloat(getComputedStyle(k).marginRight) >= 0 && !k.hasAttribute("data-layout-narrow")); const ws = kids.map((k) => Math.round(k.getBoundingClientRect().width)); if (ws.length > 1) { const mode = ws.sort((a, b) => ws.filter((x) => x === b).length - ws.filter((x) => x === a).length)[0]; for (const k of kids) { const w = Math.round(k.getBoundingClientRect().width); if (Math.abs(w - mode) > 1) out.push(`khối cùng cấp lệch độ rộng: <${tag(k)}> ${w}px, các khối khác ${mode}px`) } } }

    // 4) vùng cuộn: ngang phải chặn kéo cả trang (overscroll-behavior), không lồng cùng chiều
    const scrollers = [...document.querySelectorAll("main *")].filter((e) => { if (skip(e)) return false; const s = getComputedStyle(e); return (/(auto|scroll)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1) || (/(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 4) })
    for (const e of scrollers) { const s = getComputedStyle(e)
      if (/(auto|scroll)/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1 && s.overscrollBehaviorX === "auto") out.push(`vùng cuộn ngang chưa chặn kéo cả trang (thiếu overscroll-behavior-x: contain): <${tag(e)}>`)
      if (/(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 4 && s.overscrollBehaviorY === "auto") out.push(`vùng cuộn dọc chưa chặn kéo cả trang (thiếu overscroll-behavior-y: contain): <${tag(e)}>`)
      for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const as = getComputedStyle(a); if (scrollers.includes(a) && ((/(auto|scroll)/.test(as.overflowX) && /(auto|scroll)/.test(s.overflowX)) || (/(auto|scroll)/.test(as.overflowY) && /(auto|scroll)/.test(s.overflowY)))) { out.push(`vùng cuộn lồng nhau cùng chiều: <${tag(e)}> trong <${tag(a)}>`); break } }
    }

    // 5) cuộn một chiều không được kéo chiều kia: cuộn vùng ngang tới cuối thì trang không dịch ngang, vùng không bị trôi
    const hs = scrollers.filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1).slice(0, 4)
    for (const e of hs) { const before = e.getBoundingClientRect(); const sx = scrollX; e.scrollLeft = e.scrollWidth; await new Promise((r) => setTimeout(r, 120)) /* cho sự kiện scroll chạy */; const after = e.getBoundingClientRect(); if (scrollX !== sx || Math.abs(after.top - before.top) > 1) out.push(`cuộn ngang trong <${tag(e)}> làm dịch cả trang/vùng (trang dịch ${scrollX - sx}px, vùng trôi ${Math.round(after.top - before.top)}px)`); e.scrollLeft = 0 }
    return { out, nScrollers: scrollers.length }
  })
  report(p + " @" + w, `bố cục (${res.nScrollers} vùng cuộn)`, res.out); await page.close()
} }) }
await browser.close(); process.exit(bad ? 1 : 0)
