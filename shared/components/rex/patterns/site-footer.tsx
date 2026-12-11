// Chân trang: thương hiệu + các cột liên kết + liên hệ + địa chỉ chi nhánh + dòng pháp lý (`children`).
import NextLink from "next/link"
import { Logo } from "@/shared/components/rex/patterns/logo"
import type { ReactNode } from "react"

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
  const hasLinks = !!columns?.length
  const hasInfo = !!branches?.length || !!contact?.length
  return (
    <footer className="mx-auto grid w-full max-w-350 gap-10 px-4 pt-12 pb-8 lg:px-6">
      {hasLinks || tagline ? (
        // Hàng 1: thương hiệu bên trái, các cột liên kết chia đều bên phải.
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.3fr)_repeat(4,minmax(0,1fr))]">
          <div className="grid min-w-0 content-start gap-3 sm:col-span-2 lg:col-span-1"><Logo />{tagline ? <p className="max-w-xs text-sm text-muted-foreground">{tagline}</p> : null}</div>
          {columns?.map((c) => (
            <FooterGroup key={c.title} title={c.title} asNav><FooterLinks links={c.links} /></FooterGroup>
          ))}
        </div>
      ) : null}
      {hasInfo ? (
        // Hàng 2: địa chỉ các chi nhánh (hai cột khi đủ chỗ) và liên hệ, thẳng hàng với lưới trên.
        <div className="grid gap-8 border-t border-border pt-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,3fr)_minmax(0,1fr)]">
          <span aria-hidden className="hidden lg:block" />
          {branches?.length ? (
            <FooterGroup title="Địa chỉ"><ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2">{branches.map((b) => (<li key={b.name} className="text-sm"><span className="block">{b.name}</span><span className="text-muted-foreground">{b.address}</span></li>))}</ul></FooterGroup>
          ) : <span aria-hidden className="hidden lg:block" />}
          {contact?.length ? (
            <FooterGroup title="Liên hệ"><FooterLinks links={contact.map((c) => [c.label, c.href] as [string, string])} external /></FooterGroup>
          ) : null}
        </div>
      ) : null}
      <p className="border-t border-border pt-6 text-sm text-muted-foreground"><small>{children}</small></p>
    </footer>
  )
}
