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

import { type RedirectListParams, redirectListHref } from "../../application/redirectList";
import { describeDraft, pendingActive, type RedirectDraft } from "../../domain/release";
import { type Redirect, SOURCE_LABEL } from "../../domain/types";

type Row = { redirect: Redirect; draft?: RedirectDraft };

function DraftBadge({ draft }: { draft?: RedirectDraft }) {
  if (!draft) return null;
  return (
    <Badge variant="outline" className="font-normal">
      Nháp: {describeDraft(draft)}
    </Badge>
  );
}

const columns: ColumnDef<Row>[] = [
  {
    id: "cu",
    header: "Đường dẫn cũ",
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-2">
        <span className="truncate font-mono text-xs" title={row.original.redirect.fromPath}>
          {row.original.redirect.fromPath}
        </span>
        <DraftBadge draft={row.original.draft} />
      </span>
    ),
  },
  {
    id: "moi",
    header: "Chuyển đến",
    cell: ({ row }) => (
      <span className="block truncate font-mono text-xs text-muted-foreground" title={row.original.redirect.toPath}>
        {row.original.redirect.toPath}
      </span>
    ),
  },
  {
    id: "nguon",
    header: "Nguồn",
    meta: { width: 190 },
    cell: ({ row }) => (
      <span className="block truncate text-muted-foreground">
        {SOURCE_LABEL[row.original.redirect.source]}
      </span>
    ),
  },
  {
    id: "bat",
    header: "Trạng thái",
    meta: { width: 110 },
    cell: ({ row }) => {
      const on = pendingActive(row.original.draft, row.original.redirect.isActive);
      return (
        <Badge variant={on ? "secondary" : "outline"} className="font-normal">
          {on ? "Bật" : "Tắt"}
        </Badge>
      );
    },
  },
];

/** Danh sách chuyển hướng: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở chi tiết theo `?id=`. */
export function RedirectTable({
  rows,
  params,
  pagination,
}: {
  rows: Row[];
  params: RedirectListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Chuyển hướng"
      columns={columns}
      data={rows}
      getRowId={(r) => r.redirect.id}
      rowHref={(r) => redirectListHref(params, { id: r.redirect.id })}
      activeRowId={params.id}
      pagination={pagination}
      pageHref={(page) => redirectListHref(params, { page, id: null })}
      renderItem={(r) => (
        <>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-mono text-xs font-normal">
              {r.redirect.fromPath}
            </ItemTitle>
            <ItemDescription className="line-clamp-1 font-mono text-xs">
              → {r.redirect.toPath}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            {r.draft ? (
              <DraftBadge draft={r.draft} />
            ) : (
              !r.redirect.isActive && (
                <Badge variant="outline" className="font-normal">
                  Tắt
                </Badge>
              )
            )}
          </ItemActions>
        </>
      )}
    />
  );
}
