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

import { groupListHref, type GroupListParams } from "../../application/groupList";
import type { Group } from "../../domain/types";

/** Ảnh nhóm; chưa có thì ô trống cùng cỡ để hàng không lệch. */
function Thumb({ group }: { group: Group }) {
  return (
    <span className="flex size-10 shrink-0 overflow-hidden rounded-md bg-muted">
      {group.imageUrl && (
        <Image
          src={group.imageUrl}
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

function Flags({ group }: { group: Group }) {
  return (
    <span className="flex flex-wrap gap-1">
      {group.isFeatured && (
        <Badge variant="secondary" className="font-normal">
          Nổi bật
        </Badge>
      )}
      {group.isHidden && (
        <Badge variant="outline" className="font-normal">
          Đang ẩn
        </Badge>
      )}
    </span>
  );
}

const columns: ColumnDef<Group>[] = [
  {
    id: "nhom",
    header: "Nhóm danh mục",
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-3">
        <Thumb group={row.original} />
        <span className="truncate">{row.original.name}</span>
      </span>
    ),
  },
  {
    id: "hien-thi",
    header: "Hiển thị",
    meta: { width: 176 },
    cell: ({ row }) => <Flags group={row.original} />,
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

/** Danh sách nhóm: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa. */
export function GroupTable({
  rows,
  params,
  pagination,
}: {
  rows: Group[];
  params: GroupListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Nhóm danh mục"
      columns={columns}
      data={rows}
      getRowId={(b) => b.id}
      rowHref={(b) => `/admin/group-categories/${b.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => groupListHref(params, { page })}
      renderItem={(b) => (
        <>
          <ItemMedia>
            <Thumb group={b} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{b.name}</ItemTitle>
            <ItemDescription className="line-clamp-1">/{b.slug}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Flags group={b} />
          </ItemActions>
        </>
      )}
    />
  );
}
