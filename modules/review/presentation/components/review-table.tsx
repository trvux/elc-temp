"use client";

import type { ColumnDef } from "@tanstack/react-table";

import { type DataTablePage, DataTable } from "@/shared/components/rex/patterns/data-table";
import { Badge } from "@/shared/components/rex/ui/badge";
import { ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/shared/components/rex/ui/item";

import { reviewListHref, type ReviewListParams } from "../../application/reviewList";
import type { AdminReview } from "../../domain";
import { ReviewStars } from "./review-stars";

export const reviewDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" });

function StatusBadge({ published }: { published: boolean }) {
  return (
    <Badge variant={published ? "secondary" : "outline"} className="font-normal">
      {published ? "Đang hiện" : "Đã ẩn"}
    </Badge>
  );
}

const columns: ColumnDef<AdminReview>[] = [
  {
    id: "ngay",
    header: "Ngày gửi",
    meta: { width: 112 },
    cell: ({ row }) => <span className="font-mono text-xs text-muted-foreground tabular-nums">{reviewDate(row.original.createdAt)}</span>,
  },
  { id: "khach", header: "Khách", meta: { width: 176 }, cell: ({ row }) => <span className="block truncate">{row.original.reviewerName}</span> },
  { id: "sao", header: "Đánh giá", meta: { width: 96 }, cell: ({ row }) => <ReviewStars rating={row.original.rating} /> },
  {
    id: "san-pham",
    header: "Sản phẩm",
    cell: ({ row }) => <span className="block truncate text-muted-foreground">{row.original.productName ?? "—"}</span>,
  },
  { id: "trang-thai", header: "Trên website", meta: { width: 128 }, cell: ({ row }) => <StatusBadge published={row.original.isPublished} /> },
];

/** Danh sách đánh giá: bảng khi khung rộng, `Item` hai dòng khi khung hẹp. Số điện thoại chỉ ở chi tiết. */
export function ReviewTable({ rows, params, pagination }: { rows: AdminReview[]; params: ReviewListParams; pagination: DataTablePage }) {
  return (
    <DataTable
      label="Đánh giá sản phẩm"
      columns={columns}
      data={rows}
      getRowId={(r) => r.id}
      rowHref={(r) => reviewListHref(params, { id: r.id })}
      activeRowId={params.id}
      pagination={pagination}
      pageHref={(page) => reviewListHref(params, { page, id: null })}
      renderItem={(r) => (
        <>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full min-w-0 font-normal">
              <span className="truncate">{r.reviewerName}</span>
            </ItemTitle>
            <ItemDescription className="line-clamp-2 text-xs">
              {r.productName ?? "Không rõ sản phẩm"} · {reviewDate(r.createdAt)}
            </ItemDescription>
          </ItemContent>
          <ItemActions className="flex-col items-end gap-1">
            <ReviewStars rating={r.rating} />
            {!r.isPublished && <StatusBadge published={false} />}
          </ItemActions>
        </>
      )}
    />
  );
}
