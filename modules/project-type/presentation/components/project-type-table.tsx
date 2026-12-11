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

import { projectTypeListHref, type ProjectTypeListParams } from "../../application/projectTypeList";
import type { ProjectTypeWithCategories } from "../../domain/types";

function Thumb({ type }: { type: ProjectTypeWithCategories }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
      {type.image && (
        <Image src={type.image} alt="" width={40} height={40} sizes="40px" className="size-10 object-cover" />
      )}
    </span>
  );
}

const columns: ColumnDef<ProjectTypeWithCategories>[] = [
  {
    id: "loai",
    header: "Loại công trình",
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-3">
        <Thumb type={row.original} />
        <span className="truncate">{row.original.name}</span>
      </span>
    ),
  },
  {
    id: "duong-dan",
    header: "Đường dẫn",
    meta: { width: 240 },
    cell: ({ row }) => (
      <span className="block truncate font-mono text-xs text-muted-foreground">
        /du-an/{row.original.slug}
      </span>
    ),
  },
  {
    id: "danh-muc",
    header: () => <span className="block text-right">Danh mục</span>,
    meta: { width: 112 },
    cell: ({ row }) => (
      <span className="block text-right font-mono text-xs text-muted-foreground tabular-nums">
        {row.original.categories.length}
      </span>
    ),
  },
  {
    id: "noi-bat",
    header: "Trang chủ",
    meta: { width: 130 },
    cell: ({ row }) => (
      <Badge variant={row.original.isFeatured ? "secondary" : "outline"} className="font-normal">
        {row.original.isFeatured ? "Nổi bật" : "Thường"}
      </Badge>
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

/** Danh sách loại công trình: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa. */
export function ProjectTypeTable({
  rows,
  params,
  pagination,
}: {
  rows: ProjectTypeWithCategories[];
  params: ProjectTypeListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Loại công trình"
      columns={columns}
      data={rows}
      getRowId={(t) => t.id}
      rowHref={(t) => `/admin/project-types/${t.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => projectTypeListHref(params, { page })}
      renderItem={(t) => (
        <>
          <ItemMedia>
            <Thumb type={t} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{t.name}</ItemTitle>
            <ItemDescription className="line-clamp-1">
              {t.categories.length} danh mục · /du-an/{t.slug}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            {t.isFeatured && (
              <Badge variant="secondary" className="font-normal">
                Nổi bật
              </Badge>
            )}
          </ItemActions>
        </>
      )}
    />
  );
}
