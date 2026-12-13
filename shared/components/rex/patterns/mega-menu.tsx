"use client"
// Menu chính trên máy tính (từ lg, 1024px). Mục có `columns` mở bảng lớn nhiều cột (shadcn NavigationMenu, Base UI: bàn phím, Esc, hover và bấm); mục không có là liên kết thẳng.
// Cột đầu (`big`) chữ lớn hơn: "thứ ELC bán", các cột sau thu hẹp dần.
import { ArrowUpRight } from "lucide-react"
import NextLink from "next/link"
import { MonoLabel as Label } from "@/shared/components/rex/patterns/mono-label"
import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from "@/shared/components/rex/ui/navigation-menu"
import type { MenuGroup } from "@/shared/lib/rex-menu"

export function MegaMenu({ menu, current }: { menu: MenuGroup[]; current?: string }) {
  // Bảng lớn bám vào cả <header>, không bám theo nút: mọi mục mở ra cùng một vị trí và cùng bề rộng (không nhảy, không đổi hướng).
  return (
    <NavigationMenu aria-label="Điều hướng chính" align="center" anchor={() => document.querySelector("header")} className="hidden lg:flex">
      <NavigationMenuList className="gap-1">
        {menu.map((g) => (
          <NavigationMenuItem key={g.label}>
            {g.columns ? (
              <>
                <NavigationMenuTrigger>{g.label}</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="grid w-4xl max-w-full auto-cols-fr grid-flow-col gap-8 p-6">
                    {g.columns.map((c) => (
                      <div key={c.heading} className="grid min-w-0 content-start gap-1">
                        <Label>{c.heading}</Label>
                        <ul className="grid gap-0.5">
                          {c.links.map((l) => (
                            <li key={l.label}>
                              <NavigationMenuLink render={<NextLink href={l.href} />} className={c.big ? "min-h-10 text-base" : "min-h-8"}>{l.label}</NavigationMenuLink>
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
