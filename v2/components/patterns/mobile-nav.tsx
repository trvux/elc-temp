"use client"
// Menu điện thoại (< md): nút "Menu" mở sheet từ phải. Ô tìm kiếm luôn ở trên cùng. Mục có menu con đi sâu MỘT cấp bằng cách TRƯỢT ngang (hai ngăn
// cạnh nhau, cùng khung cao cố định, mỗi ngăn tự cuộn) nên không nhảy bố cục khi vào/ra; bỏ chuyển động khi người dùng bật giảm chuyển động.
// Mục còn lại là liên kết thẳng (vùng bấm ≥ 48px). Hành động chính ở đáy. Hộp thoại do Base UI lo: bẫy focus, Esc, trả focus về nút Menu.
import { ChevronLeft, ChevronRight, Menu, Search } from "lucide-react"
import NextLink from "next/link"
import { useState } from "react"
import { Label } from "@/components/patterns/typography"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import type { MenuGroup } from "@/lib/menu"

const ROW = "flex min-h-12 w-full items-center justify-between gap-2 rounded-md px-3 text-left text-base hover:bg-secondary"

export function MobileNav({ menu, current, cta, search }: { menu: MenuGroup[]; current?: string; cta?: { label: string; href: string }; search?: boolean }) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<string | null>(null)   // ngăn con đang hiện
  const [shown, setShown] = useState<string | null>(null) // nội dung ngăn con: giữ lại khi trượt về để không biến mất giữa chuyển động
  const sub = view !== null
  const group = menu.find((g) => g.label === shown)
  return (
    <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) setView(null) }}>
      <SheetTrigger render={<Button variant="secondary" size="sm" className="md:hidden" />}><Menu aria-hidden />Menu</SheetTrigger>
      <SheetContent side="right" showCloseButton>
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
          <SheetDescription className="sr-only">Các mục chính của trang</SheetDescription>
        </SheetHeader>
        {search ? (
          <form role="search" action="#" className="px-4">
            <label htmlFor="mobile-search" className="sr-only">Tìm theo mã model hoặc tên</label>
            <div className="relative">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
              <input id="mobile-search" name="q" type="search" autoComplete="off" placeholder="Tìm mã model" className="h-12 w-full rounded-full bg-secondary pr-4 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
            </div>
          </form>
        ) : null}
        <nav aria-label="Điều hướng chính (điện thoại)" className="relative min-h-0 flex-1 overflow-hidden">
          <div className="flex h-full w-full transition-transform duration-300 ease-out motion-reduce:transition-none" style={{ transform: sub ? "translateX(-100%)" : "translateX(0)" }}>
            <ul inert={sub} className="grid h-full min-w-full content-start gap-1 overflow-y-auto overscroll-y-contain px-4">
              {menu.map((g) => (
                <li key={g.label}>
                  {g.columns ? (
                    <button type="button" onClick={() => { setShown(g.label); setView(g.label) }} className={ROW}>{g.label}<ChevronRight aria-hidden className="size-4 text-muted-foreground" /></button>
                  ) : (
                    <SheetClose render={<NextLink href={g.href} aria-current={current === g.label ? "page" : undefined} className={`${ROW} aria-[current=page]:bg-secondary`} />}>{g.label}</SheetClose>
                  )}
                </li>
              ))}
            </ul>
            <div inert={!sub} className="grid h-full min-w-full content-start gap-4 overflow-y-auto overscroll-y-contain px-4">
              <button type="button" onClick={() => setView(null)} className={ROW}><span className="inline-flex items-center gap-2"><ChevronLeft aria-hidden className="size-4" />{group?.label ?? "Quay lại"}</span></button>
              {group?.columns?.map((c) => (
                <div key={c.heading} className="grid gap-1">
                  <Label className="px-3">{c.heading}</Label>
                  <ul>{c.links.map((l) => (<li key={l.label}><SheetClose render={<NextLink href={l.href} className={ROW} />}>{l.label}</SheetClose></li>))}</ul>
                </div>
              ))}
            </div>
          </div>
        </nav>
        {cta ? <div className="p-4"><NextLink href={cta.href} prefetch={false} onClick={() => setOpen(false)} className="inline-flex h-14 w-full items-center justify-center rounded-full bg-primary px-8 text-primary-foreground">{cta.label}</NextLink></div> : null}
      </SheetContent>
    </Sheet>
  )
}
