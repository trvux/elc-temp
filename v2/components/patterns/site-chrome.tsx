// Đầu trang, skip link, chân trang: một nơi duy nhất cho mọi trang public và admin.
import NextLink from "next/link"
import { Logo } from "@/components/patterns/logo"
import { HeaderSearch } from "@/components/patterns/header-search"
import { HeroWatch } from "@/components/patterns/hero-watch"
import { MegaMenu } from "@/components/patterns/mega-menu"
import { MobileNav } from "@/components/patterns/mobile-nav"
import { buttonVariants } from "@/components/ui/button"
import type { MenuGroup } from "@/lib/menu"
import { cn } from "cn"
import type { ReactNode } from "react"

export function SkipLink() {
  return <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-dialog focus:rounded-full focus:bg-primary focus:px-6 focus:py-2 focus:text-primary-foreground">Bỏ qua điều hướng</a>
}

/** Đầu trang: THANH tràn ngang dính trên cùng (rules/interaction-motion.md mục 2): logo trái; menu chính (menu lớn từ md), ô tìm, nút chính phải;
 *  điện thoại chỉ logo + ☰ (tìm kiếm nằm trong menu). Truyền `menu` (có cột) HOẶC `nav` (liên kết phẳng).
 *  `hero`: trang có hero `[data-hero-section]` thì header ẩn ở màn đầu, trượt xuống khi cuộn qua hero. */
export function SiteHeader({ nav, menu, action, current, cta, search, hero }: { nav?: [string, string][]; menu?: MenuGroup[]; action?: ReactNode; current?: string; cta?: { label: string; href: string }; search?: boolean; hero?: boolean }) {
  const groups: MenuGroup[] = menu ?? (nav ?? []).map(([label, href]) => ({ label, href }))
  return (
    <header data-site-header data-hero={hero ? "" : undefined} className="site-bar z-header flex items-center justify-between gap-4 px-4 md:px-6">
      {hero ? <HeroWatch /> : null}
      <Logo />
      <div className="flex shrink-0 items-center gap-2">
        {groups.some((g) => g.columns) ? <MegaMenu menu={groups} current={current} /> : (
          <nav aria-label="Điều hướng chính" className="hidden md:block">
            <ul className="flex items-center gap-6 text-sm text-muted-foreground">
              {groups.map((g) => (<li key={g.label}><NextLink href={g.href} aria-current={current === g.label ? "page" : undefined} className="nav-link inline-flex min-h-8 items-center rounded-md px-2 py-1 hover:text-foreground aria-[current=page]:text-foreground">{g.label}</NextLink></li>))}
            </ul>
          </nav>
        )}
        {search ? <HeaderSearch /> : null}
        {cta ? <NextLink href={cta.href} prefetch={false} className={cn(buttonVariants({ size: "sm" }), "hidden md:inline-flex")}>{cta.label}</NextLink> : null}
        {action}
        <MobileNav menu={groups} current={current} cta={cta} search={search} />
      </div>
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
export function SiteFooter({ children, columns, contact, tagline, branches }: { children: ReactNode; columns?: FooterColumn[]; contact?: { label: string; href: string }[]; tagline?: string; branches?: { name: string; address: string }[] }) {
  return (
    <footer className="grid gap-8 p-2 pb-8 pl-6">
      {columns?.length || contact?.length || branches?.length ? (
        <div className="grid gap-8 pt-6 md:grid-cols-3 lg:grid-cols-5">
          <div className="grid min-w-0 content-start gap-3"><Logo />{tagline ? <p className="text-sm text-muted-foreground">{tagline}</p> : null}</div>
          {columns?.map((c) => (
            <FooterGroup key={c.title} title={c.title} asNav><FooterLinks links={c.links} /></FooterGroup>
          ))}
          {branches?.length ? (
            <FooterGroup title="Địa chỉ"><ul className="grid gap-2">{branches.map((b) => (<li key={b.name} className="text-sm"><span className="block">{b.name}</span><span className="text-muted-foreground">{b.address}</span></li>))}</ul></FooterGroup>
          ) : null}
          {contact?.length ? (
            <FooterGroup title="Liên hệ"><FooterLinks links={contact.map((c) => [c.label, c.href] as [string, string])} external /></FooterGroup>
          ) : null}
        </div>
      ) : null}
      <p className="text-sm text-muted-foreground"><small>{children}</small></p>
    </footer>
  )
}
