"use client"
// Hiện thông báo khi trình duyệt mất mạng, tự ẩn khi có mạng lại. Đặt một lần ở layout.
import { useSyncExternalStore } from "react"
import { Banner } from "@/components/patterns/states"

const subscribe = (cb: () => void) => { addEventListener("online", cb); addEventListener("offline", cb); return () => { removeEventListener("online", cb); removeEventListener("offline", cb) } }

export function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true)
  return online ? null : <Banner tone="warn" title="Không có kết nối mạng.">Bạn thử lại khi có mạng; biểu mẫu chưa gửi có thể cần nhập lại.</Banner>
}
