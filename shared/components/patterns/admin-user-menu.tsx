"use client";

import { ChevronsUpDown, LogOut, Monitor, Moon, PanelLeft, Search, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";

import { logoutAction } from "@/modules/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/shared/components/ui/sidebar";
import { ACCOUNT, roleLabel } from "@/shared/lib/admin-nav";

export type AdminShellUser = {
  name: string;
  email: string;
  avatar?: string | null;
  role: string;
};

const THEMES = [
  { value: "light", label: "Sáng", Icon: Sun },
  { value: "dark", label: "Tối", Icon: Moon },
  { value: "system", label: "Theo máy", Icon: Monitor },
] as const;

function UserAvatar({ user }: { user: AdminShellUser }) {
  return (
    <Avatar className="size-8 shrink-0">
      {user.avatar && <AvatarImage src={user.avatar} alt="" />}
      <AvatarFallback className="text-sm">{user.name.slice(0, 1).toUpperCase()}</AvatarFallback>
    </Avatar>
  );
}

/** Khối user ở đáy Sidebar: avatar + tên + vai trò; menu bật lên trên với tài khoản, giao diện, phím tắt, đăng xuất. */
export function AdminUserMenu({ user, onOpenSearch }: { user: AdminShellUser; onOpenSearch: () => void }) {
  const { theme, setTheme } = useTheme();
  const { isMobile, toggleSidebar } = useSidebar();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <SidebarMenuButton
            size="lg"
            className="text-foreground data-popup-open:bg-sidebar-accent"
            aria-label={`Tài khoản: ${user.name}`}
          />
        }
      >
        <UserAvatar user={user} />
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="truncate font-medium">{user.name}</span>
          <span className="truncate text-xs text-muted-foreground">{roleLabel(user.role)}</span>
        </span>
        <ChevronsUpDown className="text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side={isMobile ? "top" : "right"}
        align="end"
        sideOffset={8}
        className="w-64 rounded-xl p-1.5"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-2.5 px-2 py-2 text-sm font-normal text-foreground">
            <UserAvatar user={user} />
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate font-medium">{user.name}</span>
              <span className="truncate text-xs text-muted-foreground">{user.email}</span>
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href={ACCOUNT.href} />}>
          <UserRound />
          Tài khoản
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuLabel>Giao diện</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={theme ?? "light"} onValueChange={(v) => setTheme(String(v))}>
            {THEMES.map(({ value, label, Icon }) => (
              <DropdownMenuRadioItem key={value} value={value} closeOnClick={false}>
                <Icon />
                {label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onOpenSearch}>
          <Search />
          Tìm kiếm
          <DropdownMenuShortcut>⌘K</DropdownMenuShortcut>
        </DropdownMenuItem>
        {!isMobile && (
          <DropdownMenuItem onClick={toggleSidebar}>
            <PanelLeft />
            Thu gọn / mở menu
            <DropdownMenuShortcut>⌘B</DropdownMenuShortcut>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => logoutAction()}>
          <LogOut />
          Đăng xuất
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
