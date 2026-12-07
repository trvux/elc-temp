// Đầu trang, skip link, chân trang: một nơi duy nhất cho mọi trang public và admin.
import NextLink from "next/link"
import type { ReactNode } from "react"

export function SkipLink() {
  return <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-dialog focus:rounded-full focus:bg-primary focus:px-6 focus:py-2 focus:text-primary-foreground">Bỏ qua điều hướng</a>
}

export function SiteHeader({ brand = "ELC", nav, action, current }: { brand?: ReactNode; nav: [string, string][]; action?: ReactNode; current?: string }) {
  return (
    <header className="flex items-center justify-between gap-4 p-2 pl-6">
      <NextLink href="/" className="text-l">{brand}</NextLink>
      <nav aria-label="Điều hướng chính">
        <ul className="flex items-center gap-6 text-sm text-muted-foreground">
          {/* Trên điện thoại (< md) menu bị ẩn: menu di động (sheet) là việc của #114 (design-system/GAPS.md "tạo trước R1"), chưa làm. */}
          {nav.map(([t, h]) => (<li key={t} className="hidden md:block"><NextLink href={h} aria-current={current === t ? "page" : undefined} className="nav-link inline-flex min-h-8 items-center rounded-md px-2 hover:text-foreground aria-[current=page]:text-foreground">{t}</NextLink></li>))}
          {action ? <li>{action}</li> : null}
        </ul>
      </nav>
    </header>
  )
}

export function SiteFooter({ children }: { children: ReactNode }) {
  return <footer className="p-2 pb-8 pl-6"><p className="text-sm text-muted-foreground"><small>{children}</small></p></footer>
}
