// Dùng chung cho mọi script đo bằng trình duyệt: đường dẫn Chrome và thư mục hồ sơ tạm, chạy được trên Mac lẫn Linux (CI).
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const guess = { darwin: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", linux: "/usr/bin/google-chrome", win32: "C:/Program Files/Google/Chrome/Application/chrome.exe" }
export const CHROME = process.env.CHROME_PATH || guess[process.platform]
// Mỗi lần chạy một hồ sơ riêng: không đụng dữ liệu trình duyệt của người dùng.
export const profile = (name) => mkdtempSync(join(tmpdir(), `elc-${name}-`))
export const launchArgs = process.env.CI || process.getuid?.() === 0 ? ["--no-sandbox"] : []
