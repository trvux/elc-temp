// Thanh tiến trình: dùng <progress> gốc (trình đọc màn hình hiểu sẵn). Thiếu `value` = không xác định (đang chạy, không biết bao lâu).
import { cn } from "cn"

export function ProgressBar({ label, value, max = 100, className }: { label: string; value?: number; max?: number; className?: string }) {
  const top = max > 0 ? max : 100, v = value === undefined ? undefined : Math.min(Math.max(value, 0), top)
  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span>{label}</span>
        {v !== undefined ? <span className="tabular-nums text-muted-foreground">{Math.round((v / top) * 100)}%</span> : null}
      </div>
      <progress className="elc-progress" aria-label={label} value={v} max={top} />
    </div>
  )
}
