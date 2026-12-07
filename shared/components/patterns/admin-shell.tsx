"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { AdminSearchDialog, AdminSearchTrigger } from "@/shared/components/patterns/admin-search";
import { AdminUserMenu, type AdminShellUser } from "@/shared/components/patterns/admin-user-menu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/components/ui/breadcrumb";
import { Button } from "@/shared/components/ui/button";
import { Kbd } from "@/shared/components/ui/kbd";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from "@/shared/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/ui/tooltip";
import { OVERVIEW, crumbOf, isActiveHref, navGroupsFor, type NavItem } from "@/shared/lib/admin-nav";

export type { AdminShellUser };

function NavLink({ item, active, badge }: { item: NavItem; active: boolean; badge?: number }) {
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        tooltip={badge ? `${item.label} (${badge} mới)` : item.label}
        isActive={active}
        aria-current={active ? "page" : undefined}
        render={<Link href={item.href} prefetch={item.href === OVERVIEW.href} />}
      >
        <item.icon />
        <span>{item.label}</span>
      </SidebarMenuButton>
      {badge ? (
        <>
          <SidebarMenuBadge aria-label={`${badge} mới`}>{badge}</SidebarMenuBadge>
          {/* Thu gọn: badge thành chấm cam trên icon. */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-1 left-5 hidden size-1.5 rounded-full bg-accent-orange group-data-[collapsible=icon]:block"
          />
        </>
      ) : null}
    </SidebarMenuItem>
  );
}

function ShellSidebar({
  user,
  newInquiries,
  onOpenSearch,
}: {
  user: AdminShellUser;
  newInquiries: number;
  onOpenSearch: () => void;
}) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const contentRef = useRef<HTMLDivElement>(null);

  // Đổi trang: đóng Sheet trên điện thoại và cuộn Sidebar tới mục đang chọn (Rex không làm, ELC sửa).
  useEffect(() => {
    setOpenMobile(false);
    const box = contentRef.current;
    const item = box?.querySelector("[data-active]");
    if (!box || !item) return;
    const b = box.getBoundingClientRect();
    const r = item.getBoundingClientRect();
    // Chỉ cuộn khi mục bị khuất hoặc nằm trong vùng mờ ở đáy; mục đang thấy rõ thì để yên.
    if (r.top < b.top || r.bottom > b.bottom - b.height * 0.1) {
      box.scrollTop += r.top - b.top - (b.height - r.height) / 2;
    }
  }, [pathname, setOpenMobile]);

  return (
    <Sidebar collapsible="icon" className="group-data-[side=left]:border-r-0">
      <SidebarHeader className="gap-3 pt-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="text-foreground" render={<Link href={OVERVIEW.href} />}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary font-medium text-primary-foreground">
                E
              </span>
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="truncate font-medium">ELC Admin</span>
                <span className="truncate text-xs text-muted-foreground">Điện máy ELC</span>
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <AdminSearchTrigger onOpen={onOpenSearch} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent ref={contentRef} className="pb-6 mask-b-from-90%">
        <nav aria-label="Menu quản trị" className="flex flex-col gap-2">
          <SidebarGroup>
            <SidebarMenu>
              <NavLink item={OVERVIEW} active={isActiveHref(pathname, OVERVIEW.href)} />
            </SidebarMenu>
          </SidebarGroup>
          {navGroupsFor(user.role).map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarMenu>
                {group.items.map((item) => (
                  <NavLink
                    key={item.href}
                    item={item}
                    active={isActiveHref(pathname, item.href)}
                    badge={item.href === "/admin/inquiries" && newInquiries > 0 ? newInquiries : undefined}
                  />
                ))}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>

      <SidebarFooter className="pb-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <AdminUserMenu user={user} onOpenSearch={onOpenSearch} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

function TopBar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const pathname = usePathname();
  const { state, isMobile } = useSidebar();
  const crumb = crumbOf(pathname);
  const hint = isMobile ? "Mở menu" : state === "expanded" ? "Thu gọn menu" : "Mở rộng menu";

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 bg-background px-3 md:static md:px-4">
      <Tooltip>
        <TooltipTrigger render={<SidebarTrigger className="rounded-full text-muted-foreground hover:text-foreground" />} />
        <TooltipContent side="bottom">
          {hint}
          {!isMobile && <Kbd>⌘B</Kbd>}
        </TooltipContent>
      </Tooltip>
      <Breadcrumb className="min-w-0">
        <BreadcrumbList className="flex-nowrap">
          {crumb.group && (
            <>
              <BreadcrumbItem className="hidden text-muted-foreground sm:inline-flex">{crumb.group}</BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:block" />
            </>
          )}
          <BreadcrumbItem className="min-w-0">
            <BreadcrumbPage className="truncate">{crumb.label}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      {/* Điện thoại không có ⌘K và Sidebar nằm trong Sheet: tìm kiếm ra thanh trên. */}
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onOpenSearch}
        className="ml-auto rounded-full text-muted-foreground md:hidden"
        aria-label="Tìm kiếm"
      >
        <Search />
      </Button>
    </header>
  );
}

export function AdminShell({
  user,
  newInquiries,
  sidebarOpen = true,
  children,
}: {
  user: AdminShellUser;
  newInquiries: number;
  sidebarOpen?: boolean;
  children: React.ReactNode;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const openSearch = () => setSearchOpen(true);

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      <ShellSidebar user={user} newInquiries={newInquiries} onOpenSearch={openSearch} />
      <AdminSearchDialog open={searchOpen} onOpenChange={setSearchOpen} role={user.role} />

      <div className="relative flex min-w-0 flex-1 flex-col bg-background">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
        >
          Bỏ qua menu, tới nội dung
        </a>
        <TopBar onOpenSearch={openSearch} />
        <main id="main" className="flex min-w-0 flex-1 flex-col gap-1.5 p-1.5 pt-0">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
