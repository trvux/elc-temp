// Đầu trang, skip link, chân trang: một nơi duy nhất cho mọi trang public và admin.
import NextLink from "next/link"
import { Logo } from "@/components/patterns/logo"
import { MobileNav } from "@/components/patterns/mobile-nav"
import type { ReactNode } from "react"

export function SkipLink() {
  return <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-dialog focus:rounded-full focus:bg-primary focus:px-6 focus:py-2 focus:text-primary-foreground">Bỏ qua điều hướng</a>
}

export function SiteHeader({ nav, action, current, cta }: { nav: [string, string][]; action?: ReactNode; current?: string; cta?: { label: string; href: string } }) {
  return (
    <header className="flex items-center justify-between gap-4 p-2 pl-6">
      <Logo />
      <nav aria-label="Điều hướng chính" className="flex items-center gap-2">
        <ul className="flex items-center gap-6 text-sm text-muted-foreground">
          {nav.map(([t, h]) => (<li key={t} className="hidden md:block"><NextLink href={h} aria-current={current === t ? "page" : undefined} className="nav-link inline-flex min-h-8 items-center rounded-md px-2 py-1 hover:text-foreground aria-[current=page]:text-foreground">{t}</NextLink></li>))}
          {action ? <li>{action}</li> : null}
        </ul>
        <MobileNav nav={nav} current={current} cta={cta} />
      </nav>
    </header>
  )
}

function FooterLinks({ links, external }: { links: [string, string][]; external?: boolean }) {
  const cls = "inline-flex min-h-8 items-center text-sm"
  return <ul>{links.map(([t, h]) => (<li key={t}>{external ? <a href={h} className={cls}>{t}</a> : <NextLink href={h} className={cls}>{t}</NextLink>}</li>))}</ul>
}

function FooterGroup({ title, asNav, children }: { title: string; asNav?: boolean; children: ReactNode }) {
  const Box = asNav ? "nav" : "div"
  return (
    <Box aria-label={asNav ? title : undefined} className="grid min-w-0 content-start gap-2">
      <h2 className="font-mono text-xs leading-normal text-muted-foreground uppercase">{title}</h2>
      {children}
    </Box>
  )
}

export type FooterColumn = { title: string; links: [string, string][] }

/** Chân trang: thương hiệu + các cột liên kết + liên hệ + dòng pháp lý (`children`). Nội dung cột/liên hệ lấy từ DB (cấu hình, chi nhánh) khi nối dữ liệu. */
export function SiteFooter({ children, columns, contact, tagline }: { children: ReactNode; columns?: FooterColumn[]; contact?: { label: string; href: string }[]; tagline?: string }) {
  return (
    <footer className="grid gap-8 p-2 pb-8 pl-6">
      {columns?.length || contact?.length ? (
        <div className="grid gap-8 pt-6 md:grid-cols-4">
          <div className="grid min-w-0 content-start gap-3"><Logo />{tagline ? <p className="text-sm text-muted-foreground">{tagline}</p> : null}</div>
          {columns?.map((c) => (
            <FooterGroup key={c.title} title={c.title} asNav><FooterLinks links={c.links} /></FooterGroup>
          ))}
          {contact?.length ? (
            <FooterGroup title="Liên hệ"><FooterLinks links={contact.map((c) => [c.label, c.href] as [string, string])} external /></FooterGroup>
          ) : null}
        </div>
      ) : null}
      <p className="text-sm text-muted-foreground"><small>{children}</small></p>
    </footer>
  )
}
