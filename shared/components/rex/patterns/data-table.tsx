"use client";

import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  type RowData,
  useReactTable,
} from "@tanstack/react-table";
import Link from "next/link";

import { Item, ItemGroup } from "@/shared/components/rex/ui/item";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/shared/components/rex/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/rex/ui/table";
import { cn } from "@/shared/lib/utils";

declare module "@tanstack/react-table" {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- chữ ký phải khớp khai báo gốc
  interface ColumnMeta<TData extends RowData, TValue> {
    /** Độ rộng cố định (px). Bỏ trống: cột chia phần còn lại. */
    width?: number;
  }
}

export interface DataTablePage {
  /** Bắt đầu từ 1. */
  page: number;
  pageCount: number;
  pageSize: number;
  total: number;
}

/** Số trang hiện: trang đầu, cuối và hai bên trang đang xem; null = dấu "…". */
export function pageItems(page: number, count: number): (number | null)[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const around = [page - 1, page, page + 1].filter((p) => p > 1 && p < count);
  const out: (number | null)[] = [1];
  if (around[0] > 2) out.push(null);
  out.push(...around);
  if (around[around.length - 1] < count - 1) out.push(null);
  out.push(count);
  return out;
}

/**
 * Bảng dữ liệu admin (luật `chon-component`: `table` + `pagination`; ghép theo data-table
 * của shadcn với TanStack Table). Dữ liệu đã lọc, chia trang ở server (`manualPagination`),
 * trạng thái nằm trên URL nên phân trang là link thật.
 *
 * - Khung rộng (container ≥ 48rem): bảng tràn hết bề ngang `Pane`, chữ cột đầu thẳng hàng
 *   với nội dung phía trên. Bấm đâu trên hàng cũng mở `rowHref`, Tab dừng một lần mỗi hàng.
 * - Khung hẹp: mỗi dòng thu thành một `Item` xếp dọc (`renderItem`), không cuộn ngang.
 *   Cần một tổ tiên có class `@container` (Pane của trang).
 */
export function DataTable<T>({
  label,
  columns,
  data,
  getRowId,
  rowHref,
  renderItem,
  activeRowId,
  pagination,
  pageHref,
  rowOpensPage = false,
}: {
  /** Tên bảng cho trình đọc màn hình. */
  label: string;
  columns: ColumnDef<T>[];
  data: T[];
  getRowId: (row: T) => string;
  rowHref: (row: T) => string;
  renderItem: (row: T) => React.ReactNode;
  activeRowId?: string | null;
  pagination: DataTablePage;
  pageHref: (page: number) => string;
  /** `rowHref` mở trang khác (không phải Sheet trên trang này): cuộn lên đầu như link thường. */
  rowOpensPage?: boolean;
}) {
  // useReactTable trả hàm không ghi nhớ được; bảng ≤ 1 trang dữ liệu nên render lại không đáng kể.
  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data,
    columns,
    getRowId,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: pagination.pageCount,
    state: {
      pagination: { pageIndex: pagination.page - 1, pageSize: pagination.pageSize },
    },
  });

  const rows = table.getRowModel().rows;
  const from = (pagination.page - 1) * pagination.pageSize + 1;
  const to = from + rows.length - 1;

  return (
    <div className="flex flex-col gap-4">
      <ItemGroup aria-label={label} className="gap-1 @3xl:hidden">
        {rows.map((row) => (
          <Item
            key={row.id}
            size="sm"
            aria-current={row.id === activeRowId ? "true" : undefined}
            render={<Link href={rowHref(row.original)} scroll={rowOpensPage} />}
            className="-mx-3 w-auto rounded-lg aria-[current]:bg-muted focus-visible:border-transparent focus-visible:ring-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus"
          >
            {renderItem(row.original)}
          </Item>
        ))}
      </ItemGroup>

      <div className="-mx-6 hidden @3xl:block">
        <Table aria-label={label} className="table-fixed">
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    style={{ width: header.column.columnDef.meta?.width }}
                    className="h-9 font-normal text-muted-foreground first:pl-6 last:pr-6"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                data-state={row.id === activeRowId ? "selected" : undefined}
                className="relative cursor-pointer"
              >
                {row.getVisibleCells().map((cell, i) => {
                  const content = flexRender(cell.column.columnDef.cell, cell.getContext());
                  return (
                    <TableCell key={cell.id} className="py-3 first:pl-6 last:pr-6">
                      {i === 0 ? (
                        <Link
                          href={rowHref(row.original)}
                          scroll={rowOpensPage}
                          className="block outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:rounded-lg focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-solid focus-visible:after:outline-focus"
                        >
                          {content}
                        </Link>
                      ) : (
                        content
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <footer className="flex flex-col items-center gap-3 @xl:flex-row @xl:justify-between">
        <p className="font-mono text-xs text-muted-foreground tabular-nums">
          {from}–{to} / {pagination.total}
        </p>
        {pagination.pageCount > 1 && (
          <Pagination className="mx-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href={pageHref(pagination.page - 1)}
                  scroll={false}
                  aria-disabled={!table.getCanPreviousPage() || undefined}
                  tabIndex={table.getCanPreviousPage() ? undefined : -1}
                  className={cn(!table.getCanPreviousPage() && "pointer-events-none opacity-40")}
                />
              </PaginationItem>
              {pageItems(pagination.page, pagination.pageCount).map((p, i) => (
                <PaginationItem key={p ?? `gap-${i}`}>
                  {p === null ? (
                    <PaginationEllipsis />
                  ) : (
                    <PaginationLink
                      href={pageHref(p)}
                      scroll={false}
                      isActive={p === pagination.page}
                      aria-label={`Trang ${p}`}
                      className="font-mono"
                    >
                      {p}
                    </PaginationLink>
                  )}
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext
                  href={pageHref(pagination.page + 1)}
                  scroll={false}
                  aria-disabled={!table.getCanNextPage() || undefined}
                  tabIndex={table.getCanNextPage() ? undefined : -1}
                  className={cn(!table.getCanNextPage() && "pointer-events-none opacity-40")}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </footer>
    </div>
  );
}
