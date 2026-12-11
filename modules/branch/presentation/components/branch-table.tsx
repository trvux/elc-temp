"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { type DataTablePage, DataTable } from "@/shared/components/rex/patterns/data-table";
import { Badge } from "@/shared/components/rex/ui/badge";
import {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/shared/components/rex/ui/item";

import { branchListHref, type BranchListParams } from "../../application/branchList";
import type { Branch } from "../../domain/types";

const date = (iso: string) => new Date(iso).toLocaleDateString("vi-VN");

const columns: ColumnDef<Branch>[] = [
  {
    id: "bai",
    header: "Chi nhánh",
    cell: ({ row }) => (
      <span className="block truncate">{row.original.name}</span>
    ),
  },
  {
    id: "duong-dan",
    header: "Đường dẫn",
    meta: { width: 260 },
    cell: ({ row }) => (
      <span className="block truncate font-mono text-xs text-muted-foreground">
        /thong-tin/{row.original.slug}
      </span>
    ),
  },
  {
    id: "trang-thai",
    header: "Trạng thái",
    meta: { width: 130 },
    cell: ({ row }) => (
      <Badge variant={row.original.isPublished ? "secondary" : "outline"} className="font-normal">
        {row.original.isPublished ? "Hiển thị" : "Ẩn"}
      </Badge>
    ),
  },
  {
    id: "ngay-tao",
    header: () => <span className="block text-right">Ngày tạo</span>,
    meta: { width: 120 },
    cell: ({ row }) => (
      <span className="block text-right font-mono text-xs text-muted-foreground tabular-nums">
        {date(row.original.createdAt)}
      </span>
    ),
  },
  {
    id: "thu-tu",
    header: () => <span className="block text-right">Thứ tự</span>,
    meta: { width: 96 },
    cell: ({ row }) => (
      <span className="block text-right font-mono text-xs text-muted-foreground tabular-nums">
        {row.original.orderIndex}
      </span>
    ),
  },
];

/** Danh sách chi nhánh: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa. */
export function BranchTable({
  rows,
  params,
  pagination,
}: {
  rows: Branch[];
  params: BranchListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Chi nhánh"
      columns={columns}
      data={rows}
      getRowId={(n) => n.id}
      rowHref={(n) => `/admin/branches/${n.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => branchListHref(params, { page })}
      renderItem={(n) => (
        <>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{n.name}</ItemTitle>
            <ItemDescription className="line-clamp-1">
              {n.address} · /thong-tin/{n.slug}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            {!n.isPublished && (
              <Badge variant="outline" className="font-normal">
                Ẩn
              </Badge>
            )}
          </ItemActions>
        </>
      )}
    />
  );
}
