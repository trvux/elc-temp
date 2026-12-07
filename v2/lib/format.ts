// Định dạng số và ngày kiểu Việt Nam: MỘT nơi duy nhất (check-design cấm Intl.* và toLocale*String trong app/ và components/).
const so = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 })
const ngay = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" })
const gio = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", hour: "2-digit", minute: "2-digit", hour12: false })

/** 11890000 -> "11.890.000" */
export const formatNumber = (n: number) => so.format(n)
/** 11890000 -> "11.890.000đ" */
export const formatVnd = (n: number) => `${so.format(n)}đ`
/** Date | ISO -> "31/12/2026" (múi giờ Asia/Ho_Chi_Minh). Ngày không hợp lệ -> "" (không ném lỗi làm hỏng cả trang). */
const toDate = (d: Date | string) => { const x = typeof d === "string" ? new Date(d) : d; return Number.isNaN(x.getTime()) ? null : x }
export const formatDate = (d: Date | string) => { const x = toDate(d); return x ? ngay.format(x) : "" }
/** Date | ISO -> "09:30" */
export const formatTime = (d: Date | string) => { const x = toDate(d); return x ? gio.format(x) : "" }
