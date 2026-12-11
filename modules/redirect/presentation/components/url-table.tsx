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

import { type UrlListParams, urlListHref } from "../../application/urlList";
import { ENTITY_LABEL, type LedgerUrl, URL_STATUS_LABEL } from "../../domain/types";

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });

function StatusBadge({ u }: { u: LedgerUrl }) {
  return (
    <Badge variant={u.status === "gone" ? "destructive" : "secondary"} className="font-normal">
      {URL_STATUS_LABEL[u.status]}
      {u.status === "draft" && u.keepGone ? " · gỡ là 410" : ""}
    </Badge>
  );
}

const columns: ColumnDef<LedgerUrl>[] = [
  {
    id: "duong-dan",
    header: "Đường dẫn",
    cell: ({ row }) => (
      <span className="block truncate font-mono text-xs" title={row.original.path}>
        {row.original.path}
      </span>
    ),
  },
  {
    id: "trang-thai",
    header: "Trạng thái",
    meta: { width: 170 },
    cell: ({ row }) => <StatusBadge u={row.original} />,
  },
  {
    id: "dich",
    header: "Đích",
    meta: { width: 220 },
    cell: ({ row }) => (
      <span className="block truncate font-mono text-xs text-muted-foreground">
        {row.original.target || "-"}
      </span>
    ),
  },
  {
    id: "loai",
    header: "Loại",
    meta: { width: 130 },
    cell: ({ row }) => (
      <span className="block truncate text-muted-foreground">
        {ENTITY_LABEL[row.original.entityTable] ?? "-"}
      </span>
    ),
  },
  {
    id: "doi-luc",
    header: () => <span className="block text-right">Đổi lúc</span>,
    meta: { width: 140 },
    cell: ({ row }) => (
      <span className="block text-right font-mono text-xs text-muted-foreground tabular-nums">
        {dateTime(row.original.changedAt)}
      </span>
    ),
  },
];

/** Sổ đường dẫn: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở chi tiết theo `?duong=`. */
export function UrlTable({
  rows,
  params,
  pagination,
}: {
  rows: LedgerUrl[];
  params: UrlListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Đường dẫn"
      columns={columns}
      data={rows}
      getRowId={(u) => u.path}
      rowHref={(u) => urlListHref(params, { path: u.path })}
      activeRowId={params.path}
      pagination={pagination}
      pageHref={(page) => urlListHref(params, { page, path: null })}
      renderItem={(u) => (
        <>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-mono text-xs font-normal">{u.path}</ItemTitle>
            <ItemDescription className="line-clamp-1">
              {ENTITY_LABEL[u.entityTable] ?? "Khác"}
              {u.target ? ` · ${u.target}` : ""}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <StatusBadge u={u} />
          </ItemActions>
        </>
      )}
    />
  );
}
