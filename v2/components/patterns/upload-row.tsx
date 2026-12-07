// Một tệp trong danh sách tải lên: đang tải (có tiến trình), xong, hoặc lỗi (quá nặng, sai định dạng, mất mạng) kèm cách xử lý.
import { CircleAlert, CircleCheck } from "lucide-react"
import type { ReactNode } from "react"
import { ProgressBar } from "@/components/patterns/progress"

export function UploadRow({ name, size, state, progress, message, action }: { name: string; size: string; state: "uploading" | "done" | "error"; progress?: number; message?: string; action?: ReactNode }) {
  return (
    <li className="grid min-w-0 gap-2 rounded-lg bg-card p-4 *:min-w-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate" title={name}>{name}</p>
          <p className="text-sm text-muted-foreground tabular-nums">{size}</p>
        </div>
        {state === "done" ? <span className="inline-flex shrink-0 items-center gap-1.5 text-sm"><CircleCheck aria-hidden className="size-4 text-(--status-ok)" />Đã tải lên</span> : null}
        {state === "error" ? <span role="alert" className="inline-flex shrink-0 items-center gap-1.5 text-sm text-destructive"><CircleAlert aria-hidden className="size-4" />Không tải được</span> : null}
      </div>
      {state === "uploading" ? <ProgressBar label={`Đang tải ${name}`} value={progress} /> : null}
      {state === "error" ? <div className="flex flex-wrap items-center justify-between gap-3 text-sm"><p>{message}</p>{action}</div> : null}
    </li>
  )
}
