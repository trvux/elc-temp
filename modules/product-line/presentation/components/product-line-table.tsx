"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { type DataTablePage, DataTable } from "@/shared/components/rex/patterns/data-table";
import {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@/shared/components/rex/ui/item";

import { productLineListHref, type ProductLineListParams } from "../../application/productLineList";
import type { ProductLine } from "../../domain/types";

const prefixes = (l: ProductLine) => l.mpnPrefixes.join(", ") || "—";

/** Danh sách dòng sản phẩm: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở chi tiết (?id=). */
export function ProductLineTable({
  rows,
  brands,
  params,
  pagination,
}: {
  rows: ProductLine[];
  brands: { id: string; name: string }[];
  params: ProductLineListParams;
  pagination: DataTablePage;
}) {
  const brandName = new Map(brands.map((b) => [b.id, b.name]));
  const columns: ColumnDef<ProductLine>[] = [
    {
      id: "dong",
      header: "Dòng sản phẩm",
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
      id: "hang",
      header: "Thương hiệu",
      meta: { width: 144 },
      cell: ({ row }) => (
        <span className="block truncate">{brandName.get(row.original.brandId) ?? "—"}</span>
      ),
    },
    {
      id: "tien-to",
      header: "Tiền tố MPN",
      meta: { width: 192 },
      cell: ({ row }) => (
        <span className="block truncate font-mono text-xs text-muted-foreground">
          {prefixes(row.original)}
        </span>
      ),
    },
    {
      id: "thu-hang",
      header: () => <span className="block text-right">Thứ hạng</span>,
      meta: { width: 96 },
      cell: ({ row }) => (
        <span className="block text-right font-mono text-xs text-muted-foreground tabular-nums">
          {row.original.tierRank}
        </span>
      ),
    },
  ];

  return (
    <DataTable
      label="Dòng sản phẩm"
      columns={columns}
      data={rows}
      getRowId={(l) => l.id}
      rowHref={(l) => productLineListHref(params, { id: l.id })}
      activeRowId={params.id}
      pagination={pagination}
      pageHref={(page) => productLineListHref(params, { page, id: null })}
      renderItem={(l) => (
        <>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{l.name}</ItemTitle>
            <ItemDescription className="line-clamp-1 text-xs">
              {brandName.get(l.brandId)} · <span className="font-mono">{prefixes(l)}</span>
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              Hạng {l.tierRank}
            </span>
          </ItemActions>
        </>
      )}
    />
  );
}
