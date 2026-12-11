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

import { pageListHref, type PageListParams } from "../../application/pageList";
import type { Page } from "../../domain/types";

const date = (iso: string) => new Date(iso).toLocaleDateString("vi-VN");

const columns: ColumnDef<Page>[] = [
  {
    id: "bai",
    header: "Trang",
    cell: ({ row }) => (
      <span className="block truncate">{row.original.title}</span>
    ),
  },
  {
    id: "duong-dan",
    header: "Đường dẫn",
    meta: { width: 260 },
    cell: ({ row }) => (
      <span className="block truncate font-mono text-xs text-muted-foreground">
        /{row.original.slug}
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

/** Danh sách trang tĩnh: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa. */
export function PagesTable({
  rows,
  params,
  pagination,
}: {
  rows: Page[];
  params: PageListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Trang tĩnh"
      columns={columns}
      data={rows}
      getRowId={(n) => n.id}
      rowHref={(n) => `/admin/pages/${n.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => pageListHref(params, { page })}
      renderItem={(n) => (
        <>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{n.title}</ItemTitle>
            <ItemDescription className="line-clamp-1">
              {date(n.createdAt)} · /{n.slug}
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
