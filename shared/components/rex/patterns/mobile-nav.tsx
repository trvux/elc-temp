"use client"
// Menu điện thoại (< lg, dưới 1024px: điện thoại và máy tính bảng, vì menu ngang rộng hơn 820px), theo rules/interaction-motion.md mục 3 (ADR-0012): nút ☰ 40x40 ở mép phải thanh header; bấm thì lớp menu TOÀN MÀN HÌNH nền trang
// trượt vào từ phải (--dur-sheet --ease-sheet), nút ☰ thành X TẠI CHỖ (nút đóng của menu nằm đúng chỗ nút mở, không trượt theo lớp menu).
// Nội dung: hàng logo, ô tìm (tùy chọn), liên kết lớn xếp dọc, nút chính ở đáy. Mục có menu con đi sâu MỘT cấp bằng cách trượt ngang cùng đường cong.
// Khác Rex (ADR-0012 mục 1): Base UI lo bẫy focus, phần còn lại của trang không tương tác được, khoá cuộn, Esc đóng, trả focus về nút ☰.
import { ArrowUpRight, ChevronLeft, ChevronRight, Search } from "lucide-react"
import NextLink from "next/link"
import { useEffect, useState } from "react"
import { Burger } from "@/shared/components/rex/patterns/burger"
import { Logo } from "@/shared/components/rex/patterns/logo"
import { MonoLabel as Label } from "@/shared/components/rex/patterns/mono-label"
import { Button, buttonVariants } from "@/shared/components/rex/ui/button"
import { Sheet, SheetClose, SheetDescription, SheetPopup, SheetPortal, SheetTitle, SheetTrigger } from "@/shared/components/rex/ui/sheet"
import type { MenuGroup } from "@/shared/lib/rex-menu"
import { cn } from "cn"

const ROW = "flex min-h-12 w-full items-center justify-between gap-2 text-left text-xl text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground"

export function MobileNav({ menu, current, cta, search }: { menu: MenuGroup[]; current?: string; cta?: { label: string; href: string }; search?: boolean }) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<string | null>(null)   // ngăn con đang hiện
  const [shown, setShown] = useState<string | null>(null) // nội dung ngăn con: giữ lại khi trượt về để không biến mất giữa chuyển động
  const sub = view !== null
  const group = menu.find((g) => g.label === shown)
  // Cửa sổ rộng ra cỡ lg (xoay máy, kéo cửa sổ) khi menu đang mở: lớp menu bị lg:hidden nhưng hộp thoại vẫn khoá trang, nên đóng hẳn.
  useEffect(() => {
    const mq = matchMedia("(min-width: 64rem)"), close = () => { if (mq.matches) { setOpen(false); setView(null) } }
    mq.addEventListener("change", close); return () => mq.removeEventListener("change", close)
  }, [])
  return (
    <Sheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) setView(null) }}>
      <SheetTrigger data-mobile-menu-trigger aria-label="Mở menu" render={<Button variant="ghost" size="icon-sm" className="lg:hidden" />}><Burger /></SheetTrigger>
      <SheetPortal>
        <SheetPopup data-mobile-menu className="menu-layer fixed inset-0 z-dialog lg:hidden">
          <SheetClose data-mobile-menu-close aria-label="Đóng menu" render={<Button variant="ghost" size="icon-sm" className="absolute top-2 right-4 z-raised" />}><Burger x /></SheetClose>
          <div className="menu-slide flex h-full flex-col bg-background">
            <div className="flex h-header shrink-0 items-center px-4"><Logo /></div>
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Các mục chính của trang</SheetDescription>
            {search ? (
              <form role="search" action="/san-pham" className="px-4 pt-2">
                <label htmlFor="menu-search" className="sr-only">Tìm theo mã model hoặc tên</label>
                <div className="relative">
                  <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
                  <input id="menu-search" name="search" type="search" autoComplete="off" placeholder="Tìm mã model" className="h-12 w-full rounded-full bg-secondary pr-4 pl-10 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
                </div>
              </form>
            ) : null}
            <nav aria-label="Điều hướng chính (điện thoại)" className="relative mt-4 min-h-0 flex-1 overflow-hidden">
              <div className="flex h-full w-full transition-transform duration-sheet ease-sheet motion-reduce:transition-none" style={{ transform: sub ? "translateX(-100%)" : "translateX(0)" }}>
                <ul inert={sub} className="grid h-full min-w-full content-start overflow-y-auto overscroll-y-contain px-4">
                  {menu.map((g) => (
                    <li key={g.label}>
                      {g.columns ? (
                        <button type="button" onClick={() => { setShown(g.label); setView(g.label) }} aria-current={current === g.label ? "page" : undefined} className={ROW}>{g.label}<ChevronRight aria-hidden className="size-5" /></button>
                      ) : (
                        <SheetClose nativeButton={false} render={<NextLink href={g.href} aria-current={current === g.label ? "page" : undefined} className={ROW} />}>{g.label}<ArrowUpRight aria-hidden className="size-5" /></SheetClose>
                      )}
                    </li>
                  ))}
                </ul>
                <div inert={!sub} className="grid h-full min-w-full content-start gap-4 overflow-y-auto overscroll-y-contain px-4">
                  <button type="button" onClick={() => setView(null)} className={ROW}><span className="inline-flex items-center gap-2"><ChevronLeft aria-hidden className="size-5" />{group?.label ?? "Quay lại"}</span></button>
                  {group?.columns?.map((c) => (
                    <div key={c.heading} className="grid gap-1">
                      <Label>{c.heading}</Label>
                      <ul>{c.links.map((l) => (<li key={l.label}><SheetClose nativeButton={false} render={<NextLink href={l.href} className={ROW} />}>{l.label}</SheetClose></li>))}</ul>
                    </div>
                  ))}
                </div>
              </div>
            </nav>
            {cta ? <div className="p-4"><SheetClose nativeButton={false} render={<NextLink href={cta.href} prefetch={false} className={cn(buttonVariants({ size: "lg" }), "w-full")} />}>{cta.label}</SheetClose></div> : null}
          </div>
        </SheetPopup>
      </SheetPortal>
    </Sheet>
  )
}
