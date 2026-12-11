"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { type DataTablePage, DataTable } from "@/shared/components/rex/patterns/data-table";
import {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/shared/components/rex/ui/item";

import {
  attributeListHref,
  DATA_TYPE_LABELS,
  type AttributeListParams,
} from "../../application/attributeList";
import type { AttributeDefinition } from "../../domain/types";

const typeLabel = (d: AttributeDefinition) =>
  d.unit ? `${DATA_TYPE_LABELS[d.dataType]} (${d.unit})` : DATA_TYPE_LABELS[d.dataType];

/** Danh sách thuộc tính: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở chi tiết (?id=). */
export function AttributeTable({
  rows,
  categories,
  params,
  pagination,
}: {
  rows: AttributeDefinition[];
  categories: { id: string; name: string }[];
  params: AttributeListParams;
  pagination: DataTablePage;
}) {
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const scope = (d: AttributeDefinition) => {
    const [first, ...rest] = d.categoryIds.map((id) => categoryName.get(id)).filter(Boolean);
    if (!first) return "Chung";
    return rest.length ? `${first} +${rest.length}` : first;
  };
  const columns: ColumnDef<AttributeDefinition>[] = [
    {
      id: "thuoc-tinh",
      header: "Thuộc tính",
      cell: ({ row }) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{row.original.name}</span>
          <span className="truncate font-mono text-xs text-muted-foreground">
            {row.original.code}
          </span>
        </span>
      ),
    },
    {
      id: "danh-muc",
      header: "Danh mục",
      meta: { width: 192 },
      cell: ({ row }) => <span className="block truncate">{scope(row.original)}</span>,
    },
    {
      id: "nhom",
      header: "Nhóm hiển thị",
      meta: { width: 144 },
      cell: ({ row }) => (
        <span className="block truncate text-muted-foreground">
          {row.original.groupLabel || "—"}
        </span>
      ),
    },
    {
      id: "kieu",
      header: "Kiểu",
      meta: { width: 176 },
      cell: ({ row }) => (
        <span className="block truncate text-muted-foreground">{typeLabel(row.original)}</span>
      ),
    },
  ];

  return (
    <DataTable
      label="Thuộc tính sản phẩm"
      columns={columns}
      data={rows}
      getRowId={(d) => d.id}
      rowHref={(d) => attributeListHref(params, { id: d.id })}
      activeRowId={params.id}
      pagination={pagination}
      pageHref={(page) => attributeListHref(params, { page, id: null })}
      renderItem={(d) => (
        <>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{d.name}</ItemTitle>
            <ItemDescription className="line-clamp-1 text-xs">
              {scope(d)}
              {d.groupLabel && ` · ${d.groupLabel}`}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <span className="text-xs text-muted-foreground">{DATA_TYPE_LABELS[d.dataType]}</span>
          </ItemActions>
        </>
      )}
    />
  );
}
