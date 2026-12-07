// Đường dẫn phân cấp (breadcrumb): <nav aria-label> + <ol>. Mục cuối là trang hiện tại (aria-current), không phải liên kết.
import { ChevronRight } from "lucide-react"
import { Link } from "@/components/patterns/link"

export type Crumb = { label: string; href?: string }

export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Đường dẫn" className="min-w-0">
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1 text-sm text-muted-foreground">
        {items.map((c, i) => {
          const last = i === items.length - 1
          return (
            <li key={`${i}-${c.label}`} className="flex min-w-0 items-center gap-1">
              {c.href && !last ? <Link href={c.href} className="inline-flex min-h-6 items-center">{c.label}</Link> : <span aria-current={last ? "page" : undefined} className="min-w-0 truncate" title={c.label}>{c.label}</span>}
              {last ? null : <ChevronRight aria-hidden className="size-4 shrink-0" />}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
