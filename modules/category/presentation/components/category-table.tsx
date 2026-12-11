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

import { categoryListHref, type CategoryListParams } from "../../application/categoryList";
import type { CategoryWithGroup } from "../../domain/types";

/** Ảnh danh mục; chưa có thì ô trống cùng cỡ để hàng không lệch. */
function Thumb({ category }: { category: CategoryWithGroup }) {
  return (
    <span className="flex size-10 shrink-0 overflow-hidden rounded-md bg-muted">
      {category.imageUrl && (
        <Image
          src={category.imageUrl}
          alt=""
          width={40}
          height={40}
          sizes="40px"
          className="size-10 object-cover"
        />
      )}
    </span>
  );
}

function Flags({ category }: { category: CategoryWithGroup }) {
  return (
    <span className="flex flex-wrap gap-1">
      {category.isFeatured && (
        <Badge variant="secondary" className="font-normal">
          Nổi bật
        </Badge>
      )}
      {category.isHidden && (
        <Badge variant="outline" className="font-normal">
          Đang ẩn
        </Badge>
      )}
    </span>
  );
}

const columns: ColumnDef<CategoryWithGroup>[] = [
  {
    id: "danh-muc",
    header: "Danh mục",
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-3">
        <Thumb category={row.original} />
        <span className="truncate">{row.original.name}</span>
      </span>
    ),
  },
  {
    id: "nhom",
    header: "Nhóm",
    cell: ({ row }) => (
      <span className="block truncate text-muted-foreground">{row.original.group?.name ?? "—"}</span>
    ),
  },
  {
    id: "hien-thi",
    header: "Hiển thị",
    meta: { width: 176 },
    cell: ({ row }) => <Flags category={row.original} />,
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

/** Danh sách danh mục: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa. */
export function CategoryTable({
  rows,
  params,
  pagination,
}: {
  rows: CategoryWithGroup[];
  params: CategoryListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Danh mục"
      columns={columns}
      data={rows}
      getRowId={(b) => b.id}
      rowHref={(b) => `/admin/categories/${b.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => categoryListHref(params, { page })}
      renderItem={(b) => (
        <>
          <ItemMedia>
            <Thumb category={b} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{b.name}</ItemTitle>
            <ItemDescription className="line-clamp-1">
              {b.group?.name ?? "Chưa có nhóm"}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <Flags category={b} />
          </ItemActions>
        </>
      )}
    />
  );
}
