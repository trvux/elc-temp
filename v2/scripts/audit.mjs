// CI: kiểm ngữ nghĩa HTML + kích thước/overflow ở 4 độ rộng. Dùng: node scripts/audit.mjs http://localhost:3199 / /admin
import puppeteer from "puppeteer-core"
import { CHROME, launchArgs, profile, retry, warm } from "./browser.mjs"
import { auditSource } from "./audit-lib.mjs"
const [base, ...paths] = process.argv.slice(2); const exe = CHROME
const browser = await puppeteer.launch({ executablePath: exe, headless: true, userDataDir: profile("audit-profile"), args: [...launchArgs, "--no-first-run"] })
await warm(browser, base + (paths[0] || "/"))
let bad = 0
for (const p of paths.length ? paths : ["/"]) for (const w of (process.env.AUDIT_WIDTHS || "320,390,820,1440").split(",").map(Number)) { await retry(`${p} @${w}`, async () => {
  const page = await browser.newPage(); await page.setViewport({ width: w, height: 900 }); await page.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }])
  await page.goto(base + p, { waitUntil: "networkidle0" }); await new Promise((r) => setTimeout(r, 800))
  const r = await page.evaluate(`(${auditSource})(window)`); const issues = [...r.sem, ...r.size]; bad += issues.length
  console.log(`${p} @${w}: ${issues.length ? "LỖI\n  - " + issues.join("\n  - ") : "sạch"}`); await page.close()
}) }
await browser.close(); process.exit(bad ? 1 : 0)
