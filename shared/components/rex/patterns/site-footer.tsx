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

/** Chân trang: dải mời gửi bản vẽ (kiểu Rex: logo + một câu + nút), rồi lưới cột kiểu Aside: nhãn nhóm xám, liên kết ink 14px, địa chỉ chi nhánh,
 *  đường kẻ mảnh, bản quyền bên trái và liên hệ bên phải. Nội dung cột, địa chỉ, liên hệ lấy từ cấu hình và chi nhánh trong DB. */
export function SiteFooter({ children, columns, contact, tagline, branches, cta }: { children: ReactNode; columns?: FooterColumn[]; contact?: { label: string; href: string }[]; tagline?: string; branches?: { name: string; address: string }[]; cta?: { text: string; primary: { label: string; href: string }; secondary?: { label: string; href: string } } }) {
  return (
    <footer className="mt-12">
      {cta ? (
        <div className="flex flex-col gap-5 px-4 py-10 sm:flex-row sm:items-center sm:justify-between lg:px-6">
          <div className="flex items-center gap-4"><Logo withText={false} /><p className="text-xl tracking-tight text-balance">{cta.text}</p></div>
          <div className="flex gap-2">
            {cta.secondary ? <NextLink href={cta.secondary.href} className="inline-flex h-10 items-center rounded-full bg-secondary px-5 text-sm text-secondary-foreground">{cta.secondary.label}</NextLink> : null}
            <NextLink href={cta.primary.href} prefetch={false} className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm text-primary-foreground">{cta.primary.label}</NextLink>
          </div>
        </div>
      ) : null}
      <div className="mx-auto grid w-full max-w-350 gap-10 px-4 pt-10 pb-8 lg:px-6">
        {columns?.length || branches?.length || contact?.length ? (
          <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
            {columns?.map((c) => (
              <FooterGroup key={c.title} title={c.title} asNav><FooterLinks links={c.links} /></FooterGroup>
            ))}
            {branches?.length ? (
              <div className="sm:col-span-2 lg:col-span-3">
                <FooterGroup title="Địa chỉ"><ul className="grid gap-x-4 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">{branches.map((b) => (<li key={b.name} className="text-sm"><span className="block">{b.name}</span><span className="text-muted-foreground">{b.address}</span></li>))}</ul></FooterGroup>
              </div>
            ) : null}
            {tagline ? <p className="max-w-xs text-sm text-muted-foreground sm:col-span-2 lg:col-span-1">{tagline}</p> : null}
          </div>
        ) : null}
        <div className="flex flex-col gap-3 border-t border-border pt-5 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <small>{children}</small>
          {contact?.length ? (
            <ul aria-label="Liên hệ" className="flex flex-wrap gap-x-5 gap-y-1">
              {contact.map((c) => (<li key={c.label}><a href={c.href} className="inline-flex min-h-8 items-center hover:text-foreground">{c.label}</a></li>))}
            </ul>
          ) : null}
        </div>
      </div>
    </footer>
  )
}
