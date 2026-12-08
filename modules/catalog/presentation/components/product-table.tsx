"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { PackageIcon } from "lucide-react";
import Image from "next/image";

import { type DataTablePage, DataTable } from "@/shared/components/patterns/data-table";
import { Badge } from "@/shared/components/ui/badge";
import {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/shared/components/ui/item";

import {
  priceLabel,
  productListHref,
  type ProductListParams,
  thumbOf,
} from "../../application/productList";
import { PRODUCT_STATUS, PRODUCT_STATUS_MAP } from "../../domain/constants";
import type { ProductWithRelations } from "../../domain/types";

type Row = ProductWithRelations;

/** Chờ duyệt cần người duyệt để ý nên đậm; đang hiển thị bình thường; nháp, ngừng bán nhạt. */
function StatusBadge({ status }: { status: Row["status"] }) {
  const variant =
    status === PRODUCT_STATUS.PROPOSED
      ? "default"
      : status === PRODUCT_STATUS.PUBLISHED
        ? "secondary"
        : "outline";
  return (
    <Badge variant={variant} className="font-normal">
      {PRODUCT_STATUS_MAP[status] ?? status}
    </Badge>
  );
}

/** Ảnh nhỏ để nhận ra máy; không có ảnh thì icon. */
function Thumb({ p }: { p: Row }) {
  const src = thumbOf(p);
  return src ? (
    <Image src={src} alt="" width={40} height={40} sizes="40px" />
  ) : (
    <PackageIcon aria-hidden className="text-muted-foreground" />
  );
}

/** Mã model của biến thể mặc định (danh sách Go chỉ kèm biến thể mặc định). */
const mpnOf = (p: Row) =>
  (p.variants?.find((v) => v.id === p.defaultVariantId) ?? p.variants?.[0])?.mpn ?? "";

const columns: ColumnDef<Row>[] = [
  {
    id: "san-pham",
    header: "Sản phẩm",
    cell: ({ row }) => {
      const p = row.original;
      const mpn = mpnOf(p);
      return (
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-muted [&_img]:size-full [&_img]:object-cover">
            <Thumb p={p} />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate">{p.name}</span>
            {mpn && <span className="truncate font-mono text-xs text-muted-foreground">{mpn}</span>}
          </span>
        </span>
      );
    },
  },
  {
    id: "danh-muc",
    header: "Danh mục",
    meta: { width: 184 },
    cell: ({ row }) => (
      <span className="block truncate text-muted-foreground">{row.original.category?.name ?? "—"}</span>
    ),
  },
  {
    id: "hang",
    header: "Hãng",
    meta: { width: 104 },
    cell: ({ row }) => (
      <span className="block truncate text-muted-foreground">{row.original.brand?.name ?? "—"}</span>
    ),
  },
  {
    id: "gia",
    header: () => <span className="block text-right">Giá</span>,
    meta: { width: 208 },
    cell: ({ row }) => (
      <span className="block truncate text-right tabular-nums">
        {priceLabel(row.original)}
      </span>
    ),
  },
  {
    id: "trang-thai",
    header: "Trạng thái",
    meta: { width: 144 },
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
];

/** Danh sách sản phẩm: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa `/admin/products/[id]`. */
export function ProductTable({
  rows,
  params,
  pagination,
}: {
  rows: Row[];
  params: ProductListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Sản phẩm"
      columns={columns}
      data={rows}
      getRowId={(p) => p.id}
      rowHref={(p) => `/admin/products/${p.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => productListHref(params, { page })}
      renderItem={(p) => (
        <>
          <ItemMedia variant="image" className="bg-muted">
            <Thumb p={p} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="line-clamp-2 w-full font-normal">{p.name}</ItemTitle>
            <ItemDescription className="line-clamp-1 text-xs">
              <span className="tabular-nums">{priceLabel(p)}</span>
              {mpnOf(p) && (
                <>
                  {" · "}
                  <span className="font-mono">{mpnOf(p)}</span>
                </>
              )}
            </ItemDescription>
          </ItemContent>
          {p.status !== PRODUCT_STATUS.PUBLISHED && (
            <ItemActions>
              <StatusBadge status={p.status} />
            </ItemActions>
          )}
        </>
      )}
    />
  );
}
