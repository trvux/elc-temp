// Trạng thái lưu của admin (tự lưu nháp): đang lưu, đã lưu lúc, chưa lưu được. role=status để máy đọc màn hình đọc lịch sự.
import { CircleAlert, CircleCheck, Loader } from "lucide-react"
import { formatTime } from "@/lib/format"

export function SaveStatus({ state, at }: { state: "idle" | "saving" | "saved" | "error"; at?: Date | string }) {
  return (
    <p role="status" className="inline-flex min-h-6 items-center gap-2 text-sm text-muted-foreground">
      {state === "saving" ? <><Loader aria-hidden className="size-4 animate-spin" />Đang lưu</> : null}
      {state === "saved" ? <><CircleCheck aria-hidden className="size-4 text-(--status-ok)" />Đã lưu{at ? ` lúc ${formatTime(at)}` : ""}</> : null}
      {state === "error" ? <><CircleAlert aria-hidden className="size-4 text-destructive" />Chưa lưu được, thử lại</> : null}
    </p>
  )
}
