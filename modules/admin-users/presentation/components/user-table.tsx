"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { type DataTablePage, DataTable } from "@/shared/components/rex/patterns/data-table";
import { Badge } from "@/shared/components/rex/ui/badge";
import { ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/shared/components/rex/ui/item";

import { userListHref, type UserListParams } from "../../application/userList";
import { type AdminUser, ROLE_LABELS } from "../../domain/types";

export const nameOf = (u: AdminUser) => u.name || u.username || u.email;
export const loginDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }) : "Chưa đăng nhập";

function StatusBadge({ locked }: { locked: boolean }) {
  return locked ? (
    <Badge variant="outline" className="font-normal">Đã khoá</Badge>
  ) : (
    <Badge variant="secondary" className="font-normal">Đang hoạt động</Badge>
  );
}

const columns: ColumnDef<AdminUser>[] = [
  {
    id: "nguoi-dung",
    header: "Người dùng",
    cell: ({ row }) => (
      <span className="flex min-w-0 flex-col">
        <span className="truncate">{nameOf(row.original)}</span>
        <span className="truncate font-mono text-xs text-muted-foreground">{row.original.email}</span>
      </span>
    ),
  },
  { id: "vai-tro", header: "Vai trò", meta: { width: 160 }, cell: ({ row }) => ROLE_LABELS[row.original.role] },
  { id: "trang-thai", header: "Trạng thái", meta: { width: 144 }, cell: ({ row }) => <StatusBadge locked={row.original.status === "disabled"} /> },
  {
    id: "dang-nhap",
    header: "Đăng nhập gần nhất",
    meta: { width: 168 },
    cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground tabular-nums">{loginDate(row.original.lastLoginAt)}</span>,
  },
];

/** Danh sách tài khoản: bảng khi khung rộng, `Item` hai dòng khi khung hẹp. Bấm mở chi tiết (?id=). */
export function UserTable({ rows, params, pagination }: { rows: AdminUser[]; params: UserListParams; pagination: DataTablePage }) {
  return (
    <DataTable
      label="Người dùng"
      columns={columns}
      data={rows}
      getRowId={(u) => u.id}
      rowHref={(u) => userListHref(params, { id: u.id })}
      activeRowId={params.id}
      pagination={pagination}
      pageHref={(page) => userListHref(params, { page, id: null })}
      renderItem={(u) => (
        <>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full min-w-0 font-normal">
              <span className="truncate">{nameOf(u)}</span>
            </ItemTitle>
            <ItemDescription className="line-clamp-1 text-xs">
              {ROLE_LABELS[u.role]} · <span className="font-mono">{u.email}</span>
            </ItemDescription>
          </ItemContent>
          <ItemActions>{u.status === "disabled" && <StatusBadge locked />}</ItemActions>
        </>
      )}
    />
  );
}
