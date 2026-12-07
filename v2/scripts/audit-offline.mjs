// CI: thông báo mất mạng. Dùng: node scripts/audit-offline.mjs http://localhost:3299 /
// Tải trang (không được có lỗi hydration/console), tắt mạng giả lập -> phải hiện thông báo role=status "Không có kết nối mạng", bật lại -> phải mất.
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, retry, warm } from "./browser.mjs"
const [base, ...paths] = process.argv.slice(2)
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile("off-profile"), args: launchArgs })
await warm(browser, base + (paths[0] || "/"))
let bad = 0; const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const report = (p, name, issues) => { bad += issues.length; console.log(`${p} ${name}: ${issues.length ? "LỖI\n  - " + issues.join("\n  - ") : "sạch"}`) }
const shown = (page) => page.evaluate(() => [...document.querySelectorAll('[role="status"]')].some((e) => /Không có kết nối mạng/.test(e.textContent || "") && e.getBoundingClientRect().height > 0))

for (const p of paths.length ? paths : ["/"]) { await retry(p, async () => {
  const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 }); const issues = []
  page.on("pageerror", (e) => issues.push(`lỗi trang: ${String(e).slice(0, 120)}`))
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource|favicon/i.test(m.text())) issues.push(`console.error: ${m.text().slice(0, 120)}`) })
  await page.goto(base + p, { waitUntil: "networkidle0" }); await sleep(500)
  if (await shown(page)) issues.push("đang online mà đã hiện thông báo mất mạng")
  await page.setOfflineMode(true); await sleep(600)
  if (!(await shown(page))) issues.push("không hiện thông báo khi mất mạng (role=status 'Không có kết nối mạng')")
  await page.setOfflineMode(false); await sleep(600)
  if (await shown(page)) issues.push("có mạng lại mà thông báo vẫn còn")
  report(p, "thông báo mất mạng", issues); await page.close()
}) }
await browser.close(); process.exit(bad ? 1 : 0)
