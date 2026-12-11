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

import {
  contactListHref,
  type ContactListParams,
  typeLabel,
} from "../../application/contactList";
import type { Contact } from "../../domain";

/** Hiện/ẩn trên website: ẩn thì nhạt để mắt lướt qua. */
function VisibilityBadge({ active }: { active: boolean }) {
  return (
    <Badge variant={active ? "secondary" : "outline"} className="font-normal">
      {active ? "Đang hiện" : "Đang ẩn"}
    </Badge>
  );
}

const titleOf = (c: Contact) => c.label || typeLabel(c.type);
/** Tên loại chỉ hiện thêm khi nhãn khác nó ("Mail" → "Email"); trùng thì bỏ cho khỏi lặp. */
const subLabel = (c: Contact) =>
  c.label && c.label.trim().toLowerCase() !== typeLabel(c.type).toLowerCase()
    ? typeLabel(c.type)
    : null;

const columns: ColumnDef<Contact>[] = [
  {
    id: "kenh",
    header: "Kênh",
    meta: { width: 200 },
    cell: ({ row }) => {
      const sub = subLabel(row.original);
      return (
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{titleOf(row.original)}</span>
          {sub && <span className="truncate text-xs text-muted-foreground">{sub}</span>}
        </span>
      );
    },
  },
  {
    id: "gia-tri",
    header: "Số, địa chỉ",
    cell: ({ row }) => (
      <span className="block truncate font-mono text-xs text-muted-foreground">
        {row.original.value}
      </span>
    ),
  },
  {
    id: "hien",
    header: "Trên website",
    meta: { width: 128 },
    cell: ({ row }) => <VisibilityBadge active={row.original.isActive} />,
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

/** Danh sách kênh: bảng khi khung rộng, `Item` hai dòng khi khung hẹp. Bấm mở chi tiết (?id=). */
export function ContactTable({
  rows,
  params,
  pagination,
}: {
  rows: Contact[];
  params: ContactListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Kênh liên hệ"
      columns={columns}
      data={rows}
      getRowId={(c) => c.id}
      rowHref={(c) => contactListHref(params, { id: c.id })}
      activeRowId={params.id}
      pagination={pagination}
      pageHref={(page) => contactListHref(params, { page, id: null })}
      renderItem={(c) => (
        <>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{titleOf(c)}</ItemTitle>
            <ItemDescription className="line-clamp-1 text-xs">
              {subLabel(c) && `${subLabel(c)} · `}
              <span className="font-mono">{c.value}</span>
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            <VisibilityBadge active={c.isActive} />
          </ItemActions>
        </>
      )}
    />
  );
}
