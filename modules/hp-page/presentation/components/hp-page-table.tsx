"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Image from "next/image";

import { type DataTablePage, DataTable } from "@/shared/components/rex/patterns/data-table";
import {
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/shared/components/rex/ui/item";

import { hpPageListHref, type HpPageListParams } from "../../application/hpPageList";
import type { HpPage } from "../../domain";

/** Ảnh vuông nhỏ; chưa có thì ô trống cùng cỡ để hàng không lệch. */
function Thumb({ page }: { page: HpPage }) {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
      {page.imageUrl && (
        <Image
          src={page.imageUrl}
          alt=""
          width={40}
          height={40}
          sizes="40px"
          className="size-10 object-contain p-1"
        />
      )}
    </span>
  );
}

/** Điều kiện lọc gộp một dòng: giá trị thuộc tính, số danh mục, số thương hiệu. */
function filterSummary(p: HpPage): string {
  const parts = [
    p.attributeValues.join(", "),
    p.categoryIds.length ? `${p.categoryIds.length} danh mục` : "",
    p.brandIds.length ? `${p.brandIds.length} thương hiệu` : "",
  ].filter(Boolean);
  return parts.join(" · ");
}

const columns: ColumnDef<HpPage>[] = [
  {
    id: "trang",
    header: "Trang",
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-3">
        <Thumb page={row.original} />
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
    id: "loc",
    header: "Điều kiện lọc",
    cell: ({ row }) => (
      <span className="block truncate text-muted-foreground">{filterSummary(row.original)}</span>
    ),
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

/** Danh sách trang công suất: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa. */
export function HpPageTable({
  rows,
  params,
  pagination,
}: {
  rows: HpPage[];
  params: HpPageListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Trang công suất"
      columns={columns}
      data={rows}
      getRowId={(p) => p.id}
      rowHref={(p) => `/admin/hp-pages/${p.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => hpPageListHref(params, { page })}
      renderItem={(p) => (
        <>
          <ItemMedia>
            <Thumb page={p} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{p.name}</ItemTitle>
            <ItemDescription className="line-clamp-1 font-mono text-xs">
              /san-pham/{p.slug}
            </ItemDescription>
          </ItemContent>
        </>
      )}
    />
  );
}
