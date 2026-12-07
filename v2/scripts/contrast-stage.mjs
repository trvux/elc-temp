// Đo tương phản chữ nằm trên gradient + kính bằng ĐIỂM ẢNH thật. Dùng: node scripts/contrast-stage.mjs http://localhost:3199/
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, retry, warm } from "./browser.mjs"
const url = process.argv[2]; const exe = CHROME
const browser = await puppeteer.launch({ executablePath: exe, headless: true, userDataDir: profile("contrast-profile"), args: launchArgs })
await warm(browser, url)
let bad = 0
for (const mode of ["light", "dark"]) for (const [w, h] of [[1440, 900], [390, 844]]) { await retry(`${mode} @${w}`, async () => {
  const page = await browser.newPage(); await page.setViewport({ width: w, height: h })
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: mode }, { name: "prefers-reduced-motion", value: "reduce" }])
  await page.goto(url, { waitUntil: "networkidle0" }); if (process.argv[3]) await page.addStyleTag({ content: process.argv[3] }); await page.evaluate((m) => document.documentElement.classList.toggle("dark", m === "dark"), mode); await new Promise((r) => setTimeout(r, 600))
  // KHÔNG nới cửa sổ ra bằng cả trang: bố cục dùng svh sẽ giãn theo, vị trí lệch. Giữ cửa sổ thật, chụp từng màn rồi ghép.
  const hh = await page.evaluate(() => document.documentElement.scrollHeight)
  // 1) lấy chữ trong .stage, màu và vị trí
  await page.evaluate((s) => { window.__SEL = s }, process.env.SEL || "main *")
  const items = await page.evaluate(() => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 1; const cx = cv.getContext("2d", { willReadFrequently: true })
    const rgba = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = "#000"; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255] }
    return [...document.querySelectorAll(window.__SEL)].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest(".sr-only") && e.getBoundingClientRect().width > 2)
      .filter((e) => !e.closest("[disabled],[aria-disabled=true],[aria-hidden=true]"))  /* điều khiển vô hiệu được miễn (WCAG 1.4.3) */
      .filter((e) => { const b = e.getBoundingClientRect(); for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX + s.overflowY)) { const r = p.getBoundingClientRect(); if (b.right > r.right + 1 || b.left < r.left - 1 || b.bottom > r.bottom + 1 || b.top < r.top - 1) return false } } return true })  /* bị cắt khỏi vùng cuộn: chưa đo được */.map((e) => {
      const cs = getComputedStyle(e), b = e.getBoundingClientRect(), svg = e instanceof SVGElement, col = svg ? cs.fill : cs.color
      // chữ trong thanh cố định/dính (ActionBar, SectionNav): đo trên ảnh chụp tại chỗ ở cuộn 0, không trên ảnh ghép (thanh lặp lại ở mọi màn sẽ đè nội dung)
      let bar = null; for (let p = e; p && p !== document.body; p = p.parentElement) { const ps = getComputedStyle(p).position; if (ps === "fixed" || ps === "sticky") { bar = p; break } }
      if (bar) bar.setAttribute("data-cs-bar", "")
      return { text: e.textContent.trim().slice(0, 24), fg: rgba(col), bar: !!bar, x: b.x + (bar ? 0 : scrollX), y: b.y + (bar ? 0 : scrollY), w: b.width, h: b.height, px: parseFloat(cs.fontSize) * (svg ? b.width / (e.getBBox ? e.getBBox().width || 1 : 1) : 1), bold: +cs.fontWeight >= 700 }
    }).filter((i) => i.w > 2 && i.h > 2)
  })
  // 2) ẩn chữ, chụp nền thật, lấy mẫu điểm ảnh
  await page.addStyleTag({ content: "*,*::before,*::after{transition:none!important;animation:none!important}main *{color:transparent!important}main svg text{fill:transparent!important}main ::placeholder{color:transparent!important}nextjs-portal{display:none!important}body>header,body>div>header{visibility:hidden!important}" })
  await new Promise((r) => setTimeout(r, 250))
  // ảnh tại chỗ (cuộn 0) cho chữ trong thanh cố định/dính; sau đó ẩn các thanh để chúng không đè nội dung trong ảnh ghép
  await page.evaluate(() => window.scrollTo(0, 0)); await new Promise((r) => setTimeout(r, 300))
  const barShot = await page.screenshot({ encoding: "base64" })
  // ẩn MỌI thanh cố định/dính (kể cả nằm ngoài <main>, như ActionBar): chúng lặp ở mọi màn và đè lên nội dung trong ảnh ghép
  await page.evaluate(() => { for (const e of document.querySelectorAll("body *")) { const ps = getComputedStyle(e).position; if (ps === "fixed" || ps === "sticky") e.setAttribute("data-cs-bar", "") } })
  await page.addStyleTag({ content: "[data-cs-bar]{visibility:hidden!important}" }); await new Promise((r) => setTimeout(r, 150))
  // chụp từng màn (cuộn), ghép theo toạ độ trang
  const tiles = []; for (let y = 0; ; y += h) { await page.evaluate((t) => window.scrollTo(0, t), y); await new Promise((r) => setTimeout(r, 350)); const sy = await page.evaluate(() => scrollY); tiles.push({ y: sy, b64: await page.screenshot({ encoding: "base64" }) }); if (sy + h >= hh) break }
  const res = await page.evaluate(async (tiles, total, items, barShot) => {
    const c = document.createElement("canvas"); c.width = innerWidth; c.height = total; const cx2 = c.getContext("2d", { willReadFrequently: true })
    for (const t of tiles) { const img = new Image(); img.src = "data:image/png;base64," + t.b64; await img.decode(); cx2.drawImage(img, 0, t.y, innerWidth, img.height * innerWidth / img.width) }
    const bc = document.createElement("canvas"); bc.width = innerWidth; bc.height = innerHeight; const bx = bc.getContext("2d", { willReadFrequently: true })
    { const img = new Image(); img.src = "data:image/png;base64," + barShot; await img.decode(); bx.drawImage(img, 0, 0, innerWidth, img.height * innerWidth / img.width) }
    const lum = (r, g, b) => { const t = [r, g, b].map((v) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }); return .2126 * t[0] + .7152 * t[1] + .0722 * t[2] }
    return items.map((i) => {
      const w = Math.max(1, Math.round(i.w * .7)), h = Math.max(1, Math.round(i.h * .5)), d = (i.bar ? bx : cx2).getImageData(Math.round(i.x + i.w * .15), Math.round(i.y + i.h * .25), w, h).data, px = [] // vùng giữa chữ: bỏ góc bo tròn của nút
      for (let k = 0; k < d.length; k += 4) px.push([d[k], d[k + 1], d[k + 2]])
      px.sort((a, b) => lum(...a) - lum(...b)); const dark = px[Math.floor(px.length * .1)], light = px[Math.floor(px.length * .9)]
      const fl = lum(i.fg[0], i.fg[1], i.fg[2]); const worst = fl > lum(...px[Math.floor(px.length / 2)]) ? light : dark
      const f = [i.fg[0] * i.fg[3] + worst[0] * (1 - i.fg[3]), i.fg[1] * i.fg[3] + worst[1] * (1 - i.fg[3]), i.fg[2] * i.fg[3] + worst[2] * (1 - i.fg[3])]
      const L1 = lum(...f), L2 = lum(...worst), ratio = (Math.max(L1, L2) + .05) / (Math.min(L1, L2) + .05)
      return { text: i.text, worst: worst.join(","), fg: i.fg.slice(0, 3).map(Math.round).join(","), at: Math.round(i.x) + "," + Math.round(i.y) + " " + Math.round(i.w) + "x" + Math.round(i.h), ratio: +ratio.toFixed(2), need: i.px >= 24 || (i.px >= 18.66 && i.bold) ? 3 : 4.5, px: Math.round(i.px) }
    })
  }, tiles, hh, items, barShot)
  const fails = res.filter((r) => r.ratio < r.need); bad += fails.length
  if (res.length === 0) { bad++; console.log(`${mode} @${w}: KHÔNG ĐO ĐƯỢC chữ nào trong main (trang không có <main>, hoặc mọi chữ bị lọc?). Không có gì để đo thì không được báo "đạt".`); await page.close(); return }
  console.log(`${mode} @${w}: ${res.length} chữ, thấp nhất ${Math.min(...res.map((r) => r.ratio))}, ${fails.length ? "LỖI " + JSON.stringify(fails) : "đạt"}`); await page.close()
}) }
await browser.close(); process.exit(bad ? 1 : 0)
