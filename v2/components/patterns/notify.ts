"use client"
// Thông báo nổi ngắn (toast): MỘT cách gọi cho cả app. Dùng cho kết quả của hành động đã xong ("Đã lưu"), KHÔNG dùng cho lỗi cần đọc kỹ
// (dùng Banner hoặc ErrorSummary) vì toast tự biến mất. Tầng z-toast; <Toaster /> đặt một lần ở layout.
import { toast } from "sonner"

export const notifyOk = (message: string) => toast.success(message)
export const notifyInfo = (message: string) => toast.info(message)
export const notifyError = (message: string, retry?: () => void) => toast.error(message, retry ? { action: { label: "Thử lại", onClick: retry } } : undefined)
