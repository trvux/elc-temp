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
import { primaryImageUrl } from "@/shared/lib/image-asset";

import { newsListHref, type NewsListParams } from "../../application/newsList";
import type { News } from "../../domain/types";

const date = (iso: string) => new Date(iso).toLocaleDateString("vi-VN");

function Thumb({ news }: { news: News }) {
  const url = primaryImageUrl(news.images);
  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
      {url && <Image src={url} alt="" width={40} height={40} sizes="40px" className="size-10 object-cover" />}
    </span>
  );
}

const columns: ColumnDef<News>[] = [
  {
    id: "bai",
    header: "Bài viết",
    cell: ({ row }) => (
      <span className="flex min-w-0 items-center gap-3">
        <Thumb news={row.original} />
        <span className="truncate">{row.original.title}</span>
      </span>
    ),
  },
  {
    id: "duong-dan",
    header: "Đường dẫn",
    meta: { width: 260 },
    cell: ({ row }) => (
      <span className="block truncate font-mono text-xs text-muted-foreground">
        /tin-tuc/{row.original.slug}
      </span>
    ),
  },
  {
    id: "trang-thai",
    header: "Trạng thái",
    meta: { width: 130 },
    cell: ({ row }) => (
      <Badge variant={row.original.isPublished ? "secondary" : "outline"} className="font-normal">
        {row.original.isPublished ? "Hiển thị" : "Ẩn"}
      </Badge>
    ),
  },
  {
    id: "ngay-tao",
    header: () => <span className="block text-right">Ngày tạo</span>,
    meta: { width: 120 },
    cell: ({ row }) => (
      <span className="block text-right font-mono text-xs text-muted-foreground tabular-nums">
        {date(row.original.createdAt)}
      </span>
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

/** Danh sách tin tức: bảng khi khung rộng, `Item` khi khung hẹp. Bấm mở trang sửa. */
export function NewsTable({
  rows,
  params,
  pagination,
}: {
  rows: News[];
  params: NewsListParams;
  pagination: DataTablePage;
}) {
  return (
    <DataTable
      label="Tin tức"
      columns={columns}
      data={rows}
      getRowId={(n) => n.id}
      rowHref={(n) => `/admin/news/${n.id}`}
      rowOpensPage
      pagination={pagination}
      pageHref={(page) => newsListHref(params, { page })}
      renderItem={(n) => (
        <>
          <ItemMedia>
            <Thumb news={n} />
          </ItemMedia>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{n.title}</ItemTitle>
            <ItemDescription className="line-clamp-1">
              {date(n.createdAt)} · /tin-tuc/{n.slug}
            </ItemDescription>
          </ItemContent>
          <ItemActions>
            {!n.isPublished && (
              <Badge variant="outline" className="font-normal">
                Ẩn
              </Badge>
            )}
          </ItemActions>
        </>
      )}
    />
  );
}
