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

import { brandListHref, type BrandListParams } from "../../application/brandList";
import type { Brand } from "../../domain/types";

/** Logo trên nền trắng (logo hãng vẽ cho nền sáng); chưa có thì ô trống cùng cỡ để hàng không lệch. */
function Logo({ brand }: { brand: Brand }) {
  return (
    <span className="flex h-8 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted dark:bg-foreground">
      {brand.logoUrl && (
        <Image
          src={brand.logoUrl}
          alt=""
          width={56}
          height={32}
          sizes="56px"
          className="h-8 w-14 object-contain p-1"
        />
      )}
    </span>
  );
}

function Featured({ on }: { on: boolean }) {
  return on ? (
    <Badge variant="secondary" className="font-normal">
      Nổi bật
    </Badge>
  ) : null;
}

const columns: ColumnDef<Brand>[] = [
  {
    id: "thuong-hieu",
    header: "Thương hiệu",
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-3">
        <Logo brand={row.original} />
        <span className="truncate">{row.original.name}</span>
      </span>
    ),
  },
  {
    id: "duong-dan",
    header: "Đường dẫn",
    cell: ({ row }) => (
      <span className="block truncate font-mono text-xs text-muted-foreground">
        /san-pham/{row.original.slug}
      </span>
    ),
  },
  {
    id: "noi-bat",
    header: "Hiển thị",
    meta: { width: 128 },
    cell: ({ row }) => <Featured on={!!row.original.isFeatured} />,
  },
  {
    id: "thu-tu",
    header: () => <span className="block text-right">Thứ tự</span>,
    meta: { width: 96 },
    cell: ({ row }) => (
      <span className="block text-right font-mono text-xs text-muted-foreground tabular-nums">
        {row.original.orderIndex ?? 0}
      </span>
    ),
  },
];

/** Danh sách thương hiệu: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa. */
export function BrandTable({
  rows,
  params,
  pagination,
}: {
  rows: Brand[];
  params: BrandListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Thương hiệu"
      columns={columns}
      data={rows}
      getRowId={(b) => b.id}
      rowHref={(b) => `/admin/brands/${b.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => brandListHref(params, { page })}
      renderItem={(b) => (
        <>
          <ItemMedia>
            <Logo brand={b} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{b.name}</ItemTitle>
            <ItemDescription className="line-clamp-1 font-mono text-xs">
              /san-pham/{b.slug}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <Featured on={!!b.isFeatured} />
          </ItemActions>
        </>
      )}
    />
  );
}
