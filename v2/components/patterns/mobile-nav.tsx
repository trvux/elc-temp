"use client"
// Menu điện thoại (< md): nút "Menu" mở sheet từ phải. Mục có menu con đi sâu MỘT cấp (drill-down, có nút Quay lại), mục còn lại là liên kết thẳng
// (vùng bấm ≥ 48px). Một hành động chính ở đáy. Hộp thoại do Base UI lo: bẫy focus, Esc, trả focus về nút Menu.
import { ChevronLeft, ChevronRight, Menu } from "lucide-react"
import NextLink from "next/link"
import { useState } from "react"
import { Label } from "@/components/patterns/typography"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import type { MenuGroup } from "@/lib/menu"

const ROW = "flex min-h-12 w-full items-center justify-between gap-2 rounded-md px-3 text-left text-base hover:bg-secondary"

export function MobileNav({ menu, current, cta }: { menu: MenuGroup[]; current?: string; cta?: { label: string; href: string } }) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<string | null>(null)
  const group = menu.find((g) => g.label === view)
  return (
    <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) setView(null) }}>
      <SheetTrigger render={<Button variant="secondary" size="sm" className="md:hidden" />}><Menu aria-hidden />Menu</SheetTrigger>
      <SheetContent side="right" showCloseButton>
        <SheetHeader>
          <SheetTitle>{group ? group.label : "Điều hướng"}</SheetTitle>
          <SheetDescription className="sr-only">Các mục chính của trang</SheetDescription>
        </SheetHeader>
        <nav aria-label="Điều hướng chính (điện thoại)" className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4">
          {group ? (
            <div className="grid gap-4">
              <button type="button" onClick={() => setView(null)} className={ROW}><span className="inline-flex items-center gap-2"><ChevronLeft aria-hidden className="size-4" />Quay lại</span></button>
              {group.columns?.map((c) => (
                <div key={c.heading} className="grid gap-1">
                  <Label className="px-3">{c.heading}</Label>
                  <ul>{c.links.map((l) => (<li key={l.label}><SheetClose render={<NextLink href={l.href} className={ROW} />}>{l.label}</SheetClose></li>))}</ul>
                </div>
              ))}
            </div>
          ) : (
            <ul className="grid gap-1">
              {menu.map((g) => (
                <li key={g.label}>
                  {g.columns ? (
                    <button type="button" onClick={() => setView(g.label)} className={ROW}>{g.label}<ChevronRight aria-hidden className="size-4 text-muted-foreground" /></button>
                  ) : (
                    <SheetClose render={<NextLink href={g.href} aria-current={current === g.label ? "page" : undefined} className={`${ROW} aria-[current=page]:bg-secondary`} />}>{g.label}</SheetClose>
                  )}
                </li>
              ))}
            </ul>
          )}
        </nav>
        {cta ? <div className="p-4"><NextLink href={cta.href} prefetch={false} onClick={() => setOpen(false)} className="inline-flex h-14 w-full items-center justify-center rounded-full bg-primary px-8 text-primary-foreground">{cta.label}</NextLink></div> : null}
      </SheetContent>
    </Sheet>
  )
}
