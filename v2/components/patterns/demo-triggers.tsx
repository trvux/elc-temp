"use client"
// Nút kích hoạt cho TRANG MẪU (/mau/*): toast cần sự kiện bấm nên cần phần tử client. Không dùng ở trang thật.
import { notifyError, notifyOk } from "@/components/patterns/notify"
import { Button } from "@/components/ui/button"

export function ToastTriggers() {
  return (
    <div className="flex flex-wrap gap-4">
      <Button data-audit-toast variant="secondary" onClick={() => notifyOk("Đã lưu thay đổi.")}>Hiện toast thành công</Button>
      <Button variant="secondary" onClick={() => notifyError("Chưa lưu được.", () => notifyOk("Đã lưu thay đổi."))}>Hiện toast lỗi có thử lại</Button>
    </div>
  )
}
