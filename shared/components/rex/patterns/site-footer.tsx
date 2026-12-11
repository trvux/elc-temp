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
