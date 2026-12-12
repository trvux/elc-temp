// Đầu trang, skip link, chân trang: một nơi duy nhất cho mọi trang public và admin.
import NextLink from "next/link"
import { Logo } from "@/shared/components/rex/patterns/logo"
import { HeaderSearch } from "@/shared/components/rex/patterns/header-search"
import { HeroWatch } from "@/shared/components/rex/patterns/hero-watch"
import { MegaMenu } from "@/shared/components/rex/patterns/mega-menu"
import { MobileNav } from "@/shared/components/rex/patterns/mobile-nav"
import { buttonVariants } from "@/shared/components/rex/ui/button"
import type { MenuGroup } from "@/shared/lib/rex-menu"
import { cn } from "cn"
import type { ReactNode } from "react"

export function SkipLink() {
  return <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-dialog focus:rounded-full focus:bg-primary focus:px-6 focus:py-2 focus:text-primary-foreground">Bỏ qua điều hướng</a>
}

/** Đầu trang: THANH tràn ngang dính trên cùng (rules/interaction-motion.md mục 2): logo trái; menu chính (menu lớn từ lg), ô tìm, nút chính phải;
 *  điện thoại chỉ logo + ☰ (tìm kiếm nằm trong menu). Truyền `menu` (có cột) HOẶC `nav` (liên kết phẳng).
 *  Trang có hero `[data-hero-section]` thì header ẩn ở màn đầu, trượt xuống khi cuộn qua hero (CSS theo mốc đó nên không nhảy bố cục; `hero` ép chế độ này khi đã biết trước). */
export function SiteHeader({ nav, menu, action, current, cta, search, hero }: { nav?: [string, string][]; menu?: MenuGroup[]; action?: ReactNode; current?: string; cta?: { label: string; href: string }; search?: boolean; hero?: boolean }) {
  const groups: MenuGroup[] = menu ?? (nav ?? []).map(([label, href]) => ({ label, href }))
  return (
    <header data-site-header data-hero={hero ? "" : undefined} className="site-bar z-header flex items-center justify-between gap-4 px-4 lg:px-6">
      <HeroWatch />
      <Logo />
      <div className="flex shrink-0 items-center gap-2">
        {groups.some((g) => g.columns) ? <MegaMenu menu={groups} current={current} /> : (
          <nav aria-label="Điều hướng chính" className="hidden lg:block">
            <ul className="flex items-center gap-6 text-sm text-muted-foreground">
              {groups.map((g) => (<li key={g.label}><NextLink href={g.href} aria-current={current === g.label ? "page" : undefined} className="nav-link inline-flex min-h-8 items-center rounded-md px-2 py-1 hover:text-foreground aria-[current=page]:text-foreground">{g.label}</NextLink></li>))}
            </ul>
          </nav>
        )}
        {search ? <HeaderSearch /> : null}
        {cta ? <NextLink href={cta.href} prefetch={false} className={cn(buttonVariants({ size: "sm" }), "hidden lg:inline-flex")}>{cta.label}</NextLink> : null}
        {action}
        <MobileNav menu={groups} current={current} cta={cta} search={search} />
      </div>
    </header>
  )
}
