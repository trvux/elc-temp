"use client";

import { ChevronsUpDown, Eye, LogOut, Monitor, Moon, PanelLeft, Search, Sun, Undo2, UserRound } from "lucide-react";
import Link from "next/link";
import { useTheme } from "next-themes";

import { logoutAction } from "@/modules/auth";
import { setAdminUiAction, togglePublicUiAction } from "@/modules/dashboard/presentation/ui-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/rex/ui/avatar";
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
} from "@/shared/components/rex/ui/dropdown-menu";
import { SidebarMenuButton, useSidebar } from "@/shared/components/rex/ui/sidebar";
import { ACCOUNT, roleLabel } from "@/shared/lib/admin-nav";
import { canPreviewPublicUi } from "@/shared/lib/admin-ui";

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

function UserAvatar({ user, className = "size-8" }: { user: AdminShellUser; className?: string }) {
  return (
    <Avatar className={`${className} shrink-0`}>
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
            className="h-auto gap-2.5 px-1.5 py-1 data-popup-open:text-foreground"
            aria-label={`Tài khoản: ${user.name}`}
          />
        }
      >
        {/* Như "Log in" của Rex: một dòng chữ gọn, avatar nhỏ. */}
        <UserAvatar user={user} className="size-6" />
        <span className="min-w-0 flex-1 truncate">{user.name}</span>
        <ChevronsUpDown className="text-faint group-data-[collapsible=icon]:hidden" />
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
              <span className="truncate text-xs text-faint">{roleLabel(user.role)}</span>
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
          {!isMobile && <DropdownMenuShortcut>⌘K</DropdownMenuShortcut>}
        </DropdownMenuItem>
        {!isMobile && (
          <DropdownMenuItem onClick={toggleSidebar}>
            <PanelLeft />
            Thu gọn / mở menu
            <DropdownMenuShortcut>⌘B</DropdownMenuShortcut>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        {canPreviewPublicUi(user.email) && (
          <DropdownMenuItem onClick={() => togglePublicUiAction()}>
            <Eye />
            Bật/tắt giao diện mới cho trang công khai
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => setAdminUiAction(false)}>
          <Undo2 />
          Về giao diện cũ
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => logoutAction()}>
          <LogOut />
          Đăng xuất
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
