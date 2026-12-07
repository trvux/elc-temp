// Chụp màn hình để NGƯỜI (hoặc Claude) NHÌN trước khi đưa cho chủ dự án xem. Không phải chốt chặn CI (CI đo, không "thấy").
// Dùng: node scripts/shoot.mjs http://localhost:3200 /mau/khung /thư/mục/đích
// Ra: <tên>-{sang,toi}-{may,dt}-{dau,cuon,menu,sheet}.png (header lúc đầu trang, sau khi cuộn, mở menu lớn, mở sheet điện thoại).
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, warm } from "./browser.mjs"
const [base, path, out = "."] = process.argv.slice(2), name = path.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "trang"
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, userDataDir: profile("shoot"), args: launchArgs })
await warm(b, base + path)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
for (const [mode, m] of [["sang", "light"], ["toi", "dark"]]) {
  const p = await b.newPage(); await p.emulateMediaFeatures([{ name: "prefers-color-scheme", value: m }])
  await p.setViewport({ width: 1280, height: 720, deviceScaleFactor: 2 }); await p.goto(base + path, { waitUntil: "networkidle0" }); await sleep(500)
  await p.screenshot({ path: `${out}/${name}-${mode}-may-dau.png` })
  await p.evaluate(() => window.scrollTo(0, 420)); await sleep(500); await p.screenshot({ path: `${out}/${name}-${mode}-may-cuon.png` })
  await p.evaluate(() => window.scrollTo(0, 0)); await sleep(300)
  await p.evaluate(() => [...document.querySelectorAll("button")].find((e) => e.getAttribute("data-slot") === "navigation-menu-trigger")?.click()); await sleep(700); await p.screenshot({ path: `${out}/${name}-${mode}-may-menu.png` })
  await p.setViewport({ width: 390, height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true }); await p.goto(base + path, { waitUntil: "networkidle0" }); await sleep(500)
  await p.screenshot({ path: `${out}/${name}-${mode}-dt-dau.png` })
  await p.evaluate(() => [...document.querySelectorAll("button")].find((e) => /Menu/.test(e.textContent))?.click()); await sleep(700); await p.screenshot({ path: `${out}/${name}-${mode}-dt-sheet.png` })
  await p.close()
}
await b.close(); console.log("đã chụp vào", out)
