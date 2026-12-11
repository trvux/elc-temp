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
  elapsed,
  inquiryListHref,
  type InquiryListParams,
  interestOf,
} from "../../application/inquiryList";
import {
  CHANNEL_LABEL,
  computeLeadPriority,
  type Inquiry,
  LEAD_TYPE_LABEL,
} from "../../domain";
import { InquiryStatusBadge } from "./inquiry-status-badge";

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
  });

/** Yêu cầu mới thì đếm thời gian chờ (việc cần làm); đã xử lý thì chỉ ngày gửi. */
function When({ inquiry, now }: { inquiry: Inquiry; now: number }) {
  return (
    <span className="font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">
      {inquiry.status === "new" ? (
        <span className="text-foreground">chờ {elapsed(inquiry.createdAt, now)}</span>
      ) : (
        shortDate(inquiry.createdAt)
      )}
    </span>
  );
}

const interestText = (i: Inquiry) => {
  const interest = interestOf(i);
  return `${LEAD_TYPE_LABEL[i.leadType]}${interest ? ` · ${interest}` : ""}`;
};

function columns(now: number): ColumnDef<Inquiry>[] {
  return [
    {
      id: "khach",
      header: "Khách",
      meta: { width: 220 },
      cell: ({ row }) => (
        <span className="flex min-w-0 flex-col">
          <span className="truncate">{row.original.name || "Chưa có tên"}</span>
          <span className="truncate font-mono text-xs text-muted-foreground">
            {row.original.phone || "—"}
          </span>
        </span>
      ),
    },
    {
      id: "quan-tam",
      header: "Quan tâm",
      cell: ({ row }) => {
        const priority = computeLeadPriority(row.original);
        return (
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-muted-foreground">{interestText(row.original)}</span>
            {priority && (
              <Badge variant="outline" className="font-normal">
                {priority.label}
              </Badge>
            )}
          </span>
        );
      },
    },
    {
      id: "kenh",
      header: "Kênh",
      meta: { width: 104 },
      cell: ({ row }) => (
        <span className="text-muted-foreground">{CHANNEL_LABEL[row.original.channel]}</span>
      ),
    },
    {
      id: "trang-thai",
      header: "Trạng thái",
      meta: { width: 120 },
      cell: ({ row }) => <InquiryStatusBadge status={row.original.status} />,
    },
    {
      id: "gui",
      header: () => <span className="block text-right">Gửi</span>,
      meta: { width: 112 },
      cell: ({ row }) => (
        <span className="block text-right">
          <When inquiry={row.original} now={now} />
        </span>
      ),
    },
  ];
}

/** Danh sách yêu cầu: bảng khi khung rộng, `Item` hai dòng khi khung hẹp. Bấm mở chi tiết (?id=). */
export function InquiryTable({
  rows,
  params,
  pagination,
  now,
}: {
  rows: Inquiry[];
  params: InquiryListParams;
  pagination: DataTablePage;
  now: number;
}) {
  return (
    <DataTable
      label="Yêu cầu tư vấn"
      columns={columns(now)}
      data={rows}
      getRowId={(i) => i.id}
      rowHref={(i) => inquiryListHref(params, { id: i.id })}
      activeRowId={params.id}
      pagination={pagination}
      pageHref={(page) => inquiryListHref(params, { page, id: null })}
      renderItem={(i) => (
        <>
          <ItemContent className="min-w-0 gap-0.5">
            <ItemTitle className="w-full truncate font-normal">{i.name || "Chưa có tên"}</ItemTitle>
            <ItemDescription className="line-clamp-1 text-xs">
              <span className="font-mono">{i.phone || "—"}</span> · {CHANNEL_LABEL[i.channel]} ·{" "}
              {interestText(i)}
            </ItemDescription>
          </ItemContent>
          <ItemActions className="flex-col items-end gap-1">
            <InquiryStatusBadge status={i.status} />
            <When inquiry={i} now={now} />
          </ItemActions>
        </>
      )}
    />
  );
}
