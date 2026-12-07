"use client"
// Menu điện thoại (< md): nút "Menu" mở sheet từ phải, liệt kê mục điều hướng (vùng bấm ≥ 48px) và một hành động chính.
// Đóng khi bấm một mục. Hộp thoại do Base UI lo: bẫy focus, Esc, trả focus về nút Menu.
import { Menu } from "lucide-react"
import NextLink from "next/link"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"

export function MobileNav({ nav, current, cta }: { nav: [string, string][]; current?: string; cta?: { label: string; href: string } }) {
  const [open, setOpen] = useState(false)
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button variant="secondary" size="sm" className="md:hidden" />}><Menu aria-hidden />Menu</SheetTrigger>
      <SheetContent side="right" showCloseButton>
        <SheetHeader>
          <SheetTitle>Điều hướng</SheetTitle>
          <SheetDescription className="sr-only">Các mục chính của trang</SheetDescription>
        </SheetHeader>
        <nav aria-label="Điều hướng chính (điện thoại)" className="px-4">
          <ul className="grid gap-1">
            {nav.map(([t, h]) => (
              <li key={t}>
                <SheetClose render={<NextLink href={h} aria-current={current === t ? "page" : undefined} className="flex min-h-12 items-center rounded-md px-3 text-base aria-[current=page]:bg-secondary" />}>{t}</SheetClose>
              </li>
            ))}
          </ul>
        </nav>
        {cta ? <div className="mt-auto p-4"><NextLink href={cta.href} onClick={() => setOpen(false)} className="inline-flex h-14 w-full items-center justify-center rounded-full bg-primary px-8 text-primary-foreground">{cta.label}</NextLink></div> : null}
      </SheetContent>
    </Sheet>
  )
}
