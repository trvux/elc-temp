// Chữ hai tông (ý chính + phần xám) và nhãn mono: nguồn duy nhất, trang không tự viết lại.
import { cva, type VariantProps } from "class-variance-authority"
import type { ReactNode } from "react"
import { cn } from "cn"

const twoTone = cva("text-balance break-words", { variants: { size: { d: "text-h md:text-d", h: "text-l md:text-h", l: "text-l" } }, defaultVariants: { size: "l" } })

export function TwoTone({ as: Tag = "h2", size, lead, rest, className, ...props }: { as?: "h1" | "h2" | "h3" | "p"; lead: ReactNode; rest?: ReactNode; className?: string; id?: string } & VariantProps<typeof twoTone>) {
  return <Tag className={cn(twoTone({ size }), className)} {...props}>{lead}{rest ? <> <span className="text-muted-foreground">{rest}</span></> : null}</Tag>
}

export function Label({ as: Tag = "p", className, ...props }: { as?: "p" | "span" | "h2" | "h3" | "figcaption" | "li"; className?: string; children: ReactNode; id?: string }) {
  return <Tag className={cn("font-mono text-xs leading-normal text-muted-foreground uppercase", className)} {...props} />
}
