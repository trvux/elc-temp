"use client";

import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { countInquiriesAction } from "@/modules/inquiry";
import { AdminSearchDialog, AdminSearchTrigger, useSearchMorph } from "@/shared/components/rex/patterns/admin-search";
import { AdminUserMenu, type AdminShellUser } from "@/shared/components/rex/patterns/admin-user-menu";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/shared/components/rex/ui/breadcrumb";
import { Button } from "@/shared/components/rex/ui/button";
import { Kbd } from "@/shared/components/rex/ui/kbd";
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
} from "@/shared/components/rex/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/shared/components/rex/ui/tooltip";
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
        className="h-auto px-1.5 py-1"
      >
        {/* Như Rex: mở rộng chỉ có chữ; thu gọn còn icon. */}
        <item.icon className="hidden group-data-[collapsible=icon]:block" />
        <span>{item.label}</span>
      </SidebarMenuButton>
      {badge ? (
        <>
          <SidebarMenuBadge aria-label={`${badge} mới`}>{badge}</SidebarMenuBadge>
          {/* Thu gọn: badge thành chấm cam trên icon. */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-1 left-6 hidden size-1.5 rounded-full bg-accent-orange group-data-[collapsible=icon]:block"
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
  searchOpen,
}: {
  user: AdminShellUser;
  newInquiries: number;
  onOpenSearch: () => void;
  searchOpen: boolean;
}) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  const contentRef = useRef<HTMLDivElement | null>(null);
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const contentCallbackRef = useCallback((el: HTMLDivElement | null) => {
    contentRef.current = el;
    setBox(el);
  }, []);

  // Mép mờ chỉ bật ở phía còn nội dung bị khuất (đã cuộn tới cuối thì mục cuối không bị mờ).
  // Ghi thẳng data-* lên DOM, không qua state, để cuộn không render lại.
  useEffect(() => {
    if (!box) return;
    const update = () => {
      box.toggleAttribute("data-fade-top", box.scrollTop > 1);
      box.toggleAttribute("data-fade-bottom", box.scrollTop + box.clientHeight < box.scrollHeight - 1);
    };
    update();
    box.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(box);
    if (box.firstElementChild) ro.observe(box.firstElementChild);
    return () => {
      box.removeEventListener("scroll", update);
      ro.disconnect();
    };
    // Gắn theo phần tử thật (callback ref): trên điện thoại Sidebar nằm trong Sheet, chỉ có trong DOM khi mở.
  }, [box]);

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
      <SidebarHeader className="gap-6 px-3 pt-8 group-data-[collapsible=icon]:px-2">
        {/* Logo ảnh chưa đẹp: dùng chữ (chủ dự án chốt). Thu gọn chỉ còn "ELC". */}
        <Link
          href={OVERVIEW.href}
          aria-label="Điện Máy ELC, về Tổng quan"
          className="flex h-8 w-fit items-center rounded-md px-1.5 text-base font-medium tracking-tight whitespace-nowrap text-foreground outline-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus group-data-[collapsible=icon]:w-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0 group-data-[collapsible=icon]:text-xs"
        >
          <span className="group-data-[collapsible=icon]:hidden">Điện Máy ELC</span>
          <span aria-hidden className="hidden group-data-[collapsible=icon]:inline">
            ELC
          </span>
        </Link>
        <SidebarMenu>
          <SidebarMenuItem>
            <AdminSearchTrigger onOpen={onOpenSearch} hidden={searchOpen} />
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent
        ref={contentCallbackRef}
        className="scroll-pt-16 scroll-pb-24 overscroll-contain px-3 pt-3 pb-8 data-fade-bottom:mask-b-from-85% data-fade-top:mask-t-from-90% group-data-[collapsible=icon]:px-2"
      >
        <nav aria-label="Menu quản trị" className="flex flex-col gap-7 group-data-[collapsible=icon]:gap-3">
          <SidebarGroup className="p-0">
            <SidebarMenu className="gap-0">
              <NavLink item={OVERVIEW} active={isActiveHref(pathname, OVERVIEW.href)} />
            </SidebarMenu>
          </SidebarGroup>
          {navGroupsFor(user.role).map((group) => (
            <SidebarGroup key={group.label} className="p-0">
              <SidebarGroupLabel className="h-auto px-1.5 pb-3">{group.label}</SidebarGroupLabel>
              <SidebarMenu className="gap-0">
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

      <SidebarFooter className="px-3 pb-5 group-data-[collapsible=icon]:px-2">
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

function TopBar({ onOpenSearch, searchOpen }: { onOpenSearch: () => void; searchOpen: boolean }) {
  const pathname = usePathname();
  const { state, isMobile } = useSidebar();
  const crumb = crumbOf(pathname);
  const hint = isMobile ? "Mở menu" : state === "expanded" ? "Thu gọn menu" : "Mở rộng menu";

  return (
    <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-3 bg-background px-3 md:static md:z-auto md:px-4">
      {isMobile ? (
        // Điện thoại: không tooltip (chạm không có hover; focus trả về sau khi Sheet đóng sẽ làm hiện tooltip thừa).
        <SidebarTrigger aria-label={hint} className="rounded-full text-muted-foreground hover:text-foreground focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus" />
      ) : (
        <Tooltip>
          <TooltipTrigger render={<SidebarTrigger className="rounded-full text-muted-foreground hover:text-foreground focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus" />} />
          <TooltipContent side="bottom">
            {hint}
            <Kbd>⌘B</Kbd>
          </TooltipContent>
        </Tooltip>
      )}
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
        data-admin-search-trigger=""
        className={`search-pill ml-auto rounded-full text-faint hover:bg-transparent hover:text-faint focus-visible:border-transparent focus-visible:ring-0 md:hidden ${searchOpen ? "invisible" : ""}`}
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
  const [searchOpen, setSearchOpen] = useSearchMorph();
  const openSearch = () => setSearchOpen(true);
  // Cùng khoá và nhịp với khung cũ: số yêu cầu mới tự cập nhật mỗi phút.
  const { data: liveInquiries } = useQuery({
    queryKey: ["inquiries-new-count"],
    queryFn: async () => (await countInquiriesAction({ status: "new" })).data,
    refetchInterval: 60_000,
  });

  return (
    <SidebarProvider defaultOpen={sidebarOpen}>
      {/* Phần tử đầu tiên của khung: Tab đầu tiên rơi vào đây, trước Sidebar. */}
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
      >
        Bỏ qua menu, tới nội dung
      </a>
      <ShellSidebar user={user} newInquiries={liveInquiries ?? newInquiries} onOpenSearch={openSearch} searchOpen={searchOpen} />
      <AdminSearchDialog open={searchOpen} onOpenChange={setSearchOpen} role={user.role} />

      <div className="relative flex min-w-0 flex-1 flex-col bg-background">
        <TopBar onOpenSearch={openSearch} searchOpen={searchOpen} />
        <main id="main" tabIndex={-1} className="flex min-w-0 flex-1 flex-col gap-1.5 p-1.5 pt-0 outline-none">
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
