// Dùng chung cho mọi script đo bằng trình duyệt: đường dẫn Chrome và thư mục hồ sơ tạm, chạy được trên Mac lẫn Linux (CI).
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const guess = { darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", linux: "/usr/bin/google-chrome", win32: "C:/Program Files/Google/Chrome/Application/chrome.exe" }
export const CHROME = process.env.CHROME_PATH || guess[process.platform]
// Mỗi lần chạy một hồ sơ riêng: không đụng dữ liệu trình duyệt của người dùng.
export const profile = (name) => mkdtempSync(join(tmpdir(), `elc-${name}-`))
export const launchArgs = process.env.CI || process.getuid?.() === 0 ? ["--no-sandbox"] : []

// Trang Next có thể tự điều hướng đúng lúc đo ("Execution context was destroyed"). Thử lại có kiểm soát và in ra để không che giấu.
export async function retry(label, fn, tries = 3) {
  for (let i = 1; ; i++) {
    try { return await fn() } catch (e) {
      if (i >= tries || !/Execution context was destroyed|Target closed|Session closed|detached|Navigating frame/i.test(String(e))) throw e
      console.log(`(thử lại ${label}, lần ${i}: ${String(e).split("\n")[0].slice(0, 90)})`)
    }
  }
}

// Trình duyệt với hồ sơ mới tự tải lại trang ĐẦU TIÊN một lần (đo được: lần mở đầu có 2 yêu cầu document, các lần sau chỉ 1). Mở một trang bỏ đi để
// hấp thụ lần tải lại đó, nếu không bộ đo có thể đọc đúng lúc trang đang được thay (DOM rỗng, "Execution context was destroyed").
export async function warm(browser, url) {
  const p = await browser.newPage()
  try { await p.goto(url, { waitUntil: "networkidle0" }) } catch {}
  await new Promise((r) => setTimeout(r, 2500)); await p.close()
}
