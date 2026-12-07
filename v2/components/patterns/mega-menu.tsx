"use client"
// Menu chính trên máy tính (từ md). Mục có `columns` mở bảng lớn nhiều cột (shadcn NavigationMenu, Base UI: bàn phím, Esc, hover và bấm); mục không có là liên kết thẳng.
// Cột đầu (`big`) chữ lớn hơn: "thứ ELC bán", các cột sau thu hẹp dần.
import NextLink from "next/link"
import { Label } from "@/components/patterns/typography"
import { NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger } from "@/components/ui/navigation-menu"
import type { MenuGroup } from "@/lib/menu"

export function MegaMenu({ menu, current }: { menu: MenuGroup[]; current?: string }) {
  return (
    <NavigationMenu aria-label="Điều hướng chính" className="hidden md:flex">
      <NavigationMenuList className="gap-1">
        {menu.map((g) => (
          <NavigationMenuItem key={g.label}>
            {g.columns ? (
              <>
                <NavigationMenuTrigger>{g.label}</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="grid w-max max-w-5xl auto-cols-fr grid-flow-col gap-8 p-6">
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
              <NavigationMenuLink render={<NextLink href={g.href} aria-current={current === g.label ? "page" : undefined} />} className="min-h-9 px-4 py-2 font-medium">{g.label}</NavigationMenuLink>
            )}
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  )
}
