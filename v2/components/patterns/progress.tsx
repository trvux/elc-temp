// Thanh tiến trình: dùng <progress> gốc (trình đọc màn hình hiểu sẵn). Thiếu `value` = không xác định (đang chạy, không biết bao lâu).
import { cn } from "cn"

export function ProgressBar({ label, value, max = 100, className }: { label: string; value?: number; max?: number; className?: string }) {
  return (
    <div className={cn("grid gap-2", className)}>
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span>{label}</span>
        {value !== undefined ? <span className="tabular-nums text-muted-foreground">{Math.round((value / max) * 100)}%</span> : null}
      </div>
      <progress className="elc-progress" aria-label={label} value={value} max={max} />
    </div>
  )
}
