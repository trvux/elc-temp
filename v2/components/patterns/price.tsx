// Dòng giá: luôn giữ chỗ để bố cục không đổi. Có giá thì số (Geist Mono, đã định dạng vi-VN); chưa có thì "Liên hệ báo giá".
import { formatVnd } from "@/lib/format"

export function PriceLine({ amount }: { amount?: number | null }) {
  const has = typeof amount === "number" && amount > 0
  return (
    <p className="flex items-baseline justify-between gap-4">
      <span className="text-sm text-muted-foreground">Giá</span>
      {has ? <span className="font-mono text-l tabular-nums">{formatVnd(amount)}</span> : <span>Liên hệ báo giá</span>}
    </p>
  )
}
