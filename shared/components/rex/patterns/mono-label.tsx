// Nhãn mono nhỏ viết hoa (tiêu đề cột menu, cột chân trang).
import { cn } from "cn"
import type { ReactNode } from "react"

export function MonoLabel({ as: Tag = "p", className, ...props }: { as?: "p" | "span" | "h2" | "h3" | "figcaption" | "li"; className?: string; children: ReactNode; id?: string }) {
  return <Tag className={cn("font-mono text-xs leading-normal text-muted-foreground uppercase", className)} {...props} />
}
