"use client";

import {
  ArrowLeftRight,
  Boxes,
  Briefcase,
  Building2,
  ChevronsUpDown,
  FileText,
  Fan,
  Gauge,
  Grid2x2,
  Kanban,
  LayoutList,
  Layers,
  Link2,
  LogOut,
  MapPin,
  MessageCircle,
  Newspaper,
  Package,
  Phone,
  Search,
  Signpost,
  SlidersHorizontal,
  Star,
  Tag,
  Tags,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { logoutAction } from "@/modules/auth";
import { ThemeToggle } from "@/shared/components/theme-toggle";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
} from "@/shared/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Separator } from "@/shared/components/ui/separator";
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
} from "@/shared/components/ui/sidebar";

type NavItem = { href: string; label: string; icon: LucideIcon };

// Nhóm lại theo việc của nhân viên (ADR-0015, 10-trang/admin-tong-quan.md). URL giữ nguyên.
const GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Yêu cầu",
    items: [
      {
        href: "/admin/inquiries",
        label: "Yêu cầu tư vấn",
        icon: MessageCircle,
      },
      { href: "/admin/contacts", label: "Liên hệ", icon: Phone },
      { href: "/admin/reviews", label: "Đánh giá sản phẩm", icon: Star },
    ],
  },
  {
    label: "Sản phẩm",
    items: [
      { href: "/admin/products", label: "Sản phẩm", icon: Package },
      { href: "/admin/categories", label: "Danh mục", icon: LayoutList },
      {
        href: "/admin/group-categories",
        label: "Nhóm danh mục",
        icon: Grid2x2,
      },
      { href: "/admin/brands", label: "Thương hiệu", icon: Tag },
      { href: "/admin/product-lines", label: "Dòng sản phẩm", icon: Tags },
      {
        href: "/admin/attribute-definitions",
        label: "Thuộc tính sản phẩm",
        icon: SlidersHorizontal,
      },
      { href: "/admin/hp-pages", label: "Trang công suất", icon: Fan },
      {
        href: "/admin/catalog-page",
        label: "Trang Tất cả sản phẩm",
        icon: Boxes,
      },
    ],
  },
  {
    label: "Nội dung",
    items: [
      { href: "/admin/projects", label: "Dự án", icon: Kanban },
      { href: "/admin/services", label: "Dịch vụ", icon: Briefcase },
      { href: "/admin/project-types", label: "Loại công trình", icon: Layers },
      { href: "/admin/news", label: "Tin tức", icon: Newspaper },
      { href: "/admin/pages", label: "Trang tĩnh", icon: FileText },
    ],
  },
  {
    label: "Hệ thống",
    items: [
      { href: "/admin/branches", label: "Chi nhánh", icon: Building2 },
      { href: "/admin/urls", label: "Đường dẫn", icon: Link2 },
      { href: "/admin/redirects", label: "Chuyển hướng", icon: ArrowLeftRight },
      { href: "/admin/search-terms", label: "Từ khoá tìm kiếm", icon: Search },
    ],
  },
];

const OVERVIEW: NavItem = { href: "/admin", label: "Tổng quan", icon: Gauge };
const USERS: NavItem = {
  href: "/admin/users",
  label: "Quản lý người dùng",
  icon: Users,
};
const ROUTING: NavItem = {
  href: "/admin/routing",
  label: "Định tuyến",
  icon: Signpost,
};
const ACCOUNT: NavItem = {
  href: "/admin/account",
  label: "Tài khoản",
  icon: MapPin,
};

function allItems(): NavItem[] {
  return [OVERVIEW, ...GROUPS.flatMap((g) => g.items), USERS, ROUTING, ACCOUNT];
}

function titleOf(pathname: string): string {
  const hit = allItems()
    .filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return hit?.label ?? "Admin";
}

export type AdminShellUser = {
  name: string;
  email: string;
  avatar?: string | null;
  role: string;
};

export function AdminShell({
  user,
  newInquiries,
  children,
}: {
  user: AdminShellUser;
  newInquiries: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const canUsers = user.role !== "user";
  const canRouting = user.role === "admin" || user.role === "super_admin";
  const groups = [
    ...GROUPS,
    ...(canUsers || canRouting
      ? [
          {
            label: "Quản trị",
            items: [
              ...(canUsers ? [USERS] : []),
              ...(canRouting ? [ROUTING] : []),
            ],
          },
        ]
      : []),
  ];
  const isActive = (href: string) =>
    href === "/admin" ? pathname === href : pathname.startsWith(href);

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton size="lg" render={<Link href="/admin" />}>
                <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  E
                </span>
                <span className="flex min-w-0 flex-col leading-tight">
                  <span className="truncate font-medium">ELC Admin</span>
                  <span className="truncate text-xs text-muted-foreground">
                    Hệ thống quản trị
                  </span>
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          <nav aria-label="Menu quản trị" className="flex flex-col gap-2">
            <SidebarGroup>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    tooltip={OVERVIEW.label}
                    isActive={isActive(OVERVIEW.href)}
                    render={<Link href={OVERVIEW.href} />}
                  >
                    <OVERVIEW.icon />
                    <span>{OVERVIEW.label}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
            {groups.map((group) => (
              <SidebarGroup key={group.label}>
                <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        tooltip={item.label}
                        isActive={isActive(item.href)}
                        render={<Link href={item.href} prefetch={false} />}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                      {item.href === "/admin/inquiries" && newInquiries > 0 && (
                        <SidebarMenuBadge>{newInquiries}</SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroup>
            ))}
          </nav>
        </SidebarContent>

        <SidebarFooter>
          <SidebarMenu>
            <SidebarMenuItem>
              <DropdownMenu>
                <DropdownMenuTrigger render={<SidebarMenuButton size="lg" />}>
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm">
                    {user.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span className="truncate font-medium">{user.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {user.email}
                    </span>
                  </span>
                  <ChevronsUpDown className="ml-auto" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  side="top"
                  align="start"
                  className="min-w-56"
                >
                  <DropdownMenuItem render={<Link href="/admin/account" />}>
                    Tài khoản
                  </DropdownMenuItem>
                  <div className="flex items-center justify-between gap-2 px-2 py-1.5 text-sm">
                    Giao diện
                    <ThemeToggle />
                  </div>
                  <DropdownMenuItem onClick={() => logoutAction()}>
                    <LogOut />
                    Đăng xuất
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <div className="relative flex min-w-0 flex-1 flex-col bg-background">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
        >
          Bỏ qua menu, tới nội dung
        </a>
        <header className="flex h-14 shrink-0 items-center gap-2 px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator
            orientation="vertical"
            className="mr-2 data-[orientation=vertical]:h-4"
          />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbPage>{titleOf(pathname)}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>
        <main
          id="main"
          className="flex min-w-0 flex-1 flex-col gap-1.5 p-1.5 pt-0"
        >
          {children}
        </main>
      </div>
    </SidebarProvider>
  );
}
