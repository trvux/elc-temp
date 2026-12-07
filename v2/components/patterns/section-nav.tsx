// Thanh nhảy nhanh trong trang (chỉ điện thoại): khách bấm là tới đúng khối, không phải cuộn qua cả bảng thông số dài.
// Dính dưới đầu trang; neo đã có scroll-padding nên tiêu đề khối không bị thanh che.
import { Link } from "@/components/patterns/link"

export function SectionNav({ items }: { items: { id: string; label: string }[] }) {
  if (!items.length) return null
  return (
    <nav aria-label="Trong trang" data-section-nav className="sticky top-0 z-header overflow-x-auto overscroll-x-contain bg-background md:hidden">
      <ul className="flex w-max gap-2 p-2">
        {items.map((i) => (
          <li key={i.id}><Link href={`#${i.id}`} className="inline-flex min-h-10 items-center rounded-full bg-secondary px-4 text-sm no-underline">{i.label}</Link></li>
        ))}
      </ul>
    </nav>
  )
}
