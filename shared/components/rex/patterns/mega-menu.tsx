"use client"
// Menu chính trên máy tính (từ lg, 1024px). Mục có `columns` mở bảng lớn nhiều cột (shadcn NavigationMenu, Base UI: bàn phím, Esc, hover và bấm); mục không có là liên kết thẳng.
// Kiểu Framer: bảng là phần nối dài của header (rộng hết bề ngang, dính liền header, trang phía sau mờ đi), cột bắt đầu thẳng lề logo. Mọi cột cùng cỡ chữ và cùng chiều cao hàng để hàng thẳng nhau; nhãn cột và liên kết cùng lề trái; tên dài cắt còn 2 dòng (tên đầy đủ ở title và ở trang đích).
import { ArrowUpRight } from "lucide-react"
import NextLink from "next/link"
import { MonoLabel as Label } from "@/shared/components/rex/patterns/mono-label"
import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from "@/shared/components/rex/ui/navigation-menu"
import type { MenuGroup } from "@/shared/lib/rex-menu"

export function MegaMenu({ menu, current }: { menu: MenuGroup[]; current?: string }) {
  // Bảng lớn bám vào cả <header>, không bám theo nút: mọi mục mở ra cùng một vị trí và cùng bề rộng (không nhảy, không đổi hướng).
  return (
    <NavigationMenu aria-label="Điều hướng chính" align="center" sideOffset={0} delay={80} closeDelay={220} anchor={() => document.querySelector("header")} className="hidden lg:flex">
      <NavigationMenuList className="gap-1">
        {menu.map((g) => (
          <NavigationMenuItem key={g.label}>
            {g.columns ? (
              <>
                <NavigationMenuTrigger>{g.label}</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="flex w-screen gap-12 px-4 py-8 lg:px-6">
                    {g.columns.map((c) => (
                      <div key={c.heading} className="grid w-64 min-w-0 shrink-0 content-start gap-1">
                        <Label className="px-2.5 pb-1">{c.heading}</Label>
                        <ul className="grid gap-0.5">
                          {c.links.map((l) => (
                            <li key={l.label}>
                              <NavigationMenuLink render={<NextLink href={l.href} title={l.label} />} className="min-h-9 px-2.5 py-1.5 text-base"><span className="line-clamp-2">{l.label}</span></NavigationMenuLink>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </NavigationMenuContent>
              </>
            ) : (
              <NavigationMenuLink render={<NextLink href={g.href} aria-current={current === g.label ? "page" : undefined} />} className="min-h-9 gap-1 px-4 py-2 font-medium">{g.label}<ArrowUpRight aria-hidden className="size-3.5" /></NavigationMenuLink>
            )}
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  )
}
