"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Image from "next/image";

import { type DataTablePage, DataTable } from "@/shared/components/rex/patterns/data-table";
import { Badge } from "@/shared/components/rex/ui/badge";
import {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/shared/components/rex/ui/item";

import { serviceListHref, type ServiceListParams } from "../../application/serviceList";
import { SERVICE_LINES } from "../../domain/line";
import type { Service } from "../../domain/types";

function Thumb({ service }: { service: Service }) {
  const url = service.images?.[0]?.url;
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
      {url && (
        <Image src={url} alt="" width={40} height={40} sizes="40px" className="size-10 object-cover" />
      )}
    </span>
  );
}

function Status({ on }: { on: boolean }) {
  return (
    <Badge variant={on ? "secondary" : "outline"} className="font-normal">
      {on ? "Đang hiển thị" : "Đang ẩn"}
    </Badge>
  );
}

const columns: ColumnDef<Service>[] = [
  {
    id: "dich-vu",
    header: "Dịch vụ",
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-3">
        <Thumb service={row.original} />
        <span className="truncate">{row.original.title}</span>
      </span>
    ),
  },
  {
    id: "mang",
    header: "Mảng",
    meta: { width: 200 },
    cell: ({ row }) => (
      <span className="block truncate text-muted-foreground">
        {SERVICE_LINES[row.original.line].label}
      </span>
    ),
  },
  {
    id: "duong-dan",
    header: "Đường dẫn",
    meta: { width: 240 },
    cell: ({ row }) => (
      <span className="block truncate font-mono text-xs text-muted-foreground">
        /dich-vu/{row.original.slug}
      </span>
    ),
  },
  {
    id: "trang-thai",
    header: "Hiển thị",
    meta: { width: 150 },
    cell: ({ row }) => <Status on={row.original.isPublished} />,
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

/** Danh sách dịch vụ: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa. */
export function ServiceTable({
  rows,
  params,
  pagination,
}: {
  rows: Service[];
  params: ServiceListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Dịch vụ"
      columns={columns}
      data={rows}
      getRowId={(s) => s.id}
      rowHref={(s) => `/admin/services/${s.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => serviceListHref(params, { page })}
      renderItem={(s) => (
        <>
          <ItemMedia>
            <Thumb service={s} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{s.title}</ItemTitle>
            <ItemDescription className="line-clamp-1">{SERVICE_LINES[s.line].label}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Badge variant={s.isPublished ? "secondary" : "outline"} className="font-normal">
              {s.isPublished ? "Hiển thị" : "Ẩn"}
            </Badge>
          </ItemActions>
        </>
      )}
    />
  );
}
