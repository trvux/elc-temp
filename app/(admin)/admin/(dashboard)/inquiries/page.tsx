import Link from "next/link";

import {
  buildInquiryList,
  elapsed,
  inquiryListHref,
  interestOf,
  PAGE_SIZE,
  parseInquiryListParams,
} from "@/modules/inquiry/application/inquiryList";
import {
  CHANNEL_LABEL,
  computeLeadPriority,
  getInquiriesAction,
  INQUIRY_STATUSES,
  type Inquiry,
  LEAD_TYPE_LABEL,
} from "@/modules/inquiry";
import { InquiryDetailSheet } from "@/modules/inquiry/presentation/components/inquiry-detail-sheet";
import { InquiryExportButton } from "@/modules/inquiry/presentation/components/inquiry-export-button";
import { InquiryFilters } from "@/modules/inquiry/presentation/components/inquiry-filters";
import { InquiryStatusBadge } from "@/modules/inquiry/presentation/components/inquiry-status-badge";
import { buttonVariants } from "@/shared/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/ui/empty";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/shared/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";
import { cn } from "@/shared/lib/utils";

export const metadata = { title: "Yêu cầu tư vấn" };

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
  });

/** Yêu cầu mới thì đếm thời gian chờ (việc cần làm); đã xử lý thì chỉ ngày gửi. */
function When({ inquiry, now }: { inquiry: Inquiry; now: number }) {
  return inquiry.status === "new" ? (
    <span className="text-foreground">chờ {elapsed(inquiry.createdAt, now)}</span>
  ) : (
    <span>{shortDate(inquiry.createdAt)}</span>
  );
}

/** Giờ của lượt tải trang (trang server động, mỗi request một lần). */
function requestTime(): number {
  return Date.now();
}

/** Ngày bắt đầu kỳ theo lịch Việt Nam, dạng YYYY-MM-DD (cho API xuất Excel). */
function vnDay(ms: number): string {
  return new Date(ms + 7 * 3_600_000).toISOString().slice(0, 10);
}

/** Số trang hiện quanh trang đang xem; quá 7 trang thì rút gọn. */
function pageWindow(page: number, count: number): number[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1);
  const start = Math.max(1, Math.min(page - 2, count - 4));
  return Array.from({ length: 5 }, (_, i) => start + i);
}

export default async function InquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseInquiryListParams(await searchParams);
  const { data, error } = await getInquiriesAction(
    params.q ? { search: params.q } : undefined,
  );
  const now = requestTime();
  const view = buildInquiryList(data, params, now);

  // Chi tiết mở theo ?id=; nếu dòng đó không nằm trong kết quả tìm thì tìm trong toàn bộ.
  let active = params.id ? data.find((i) => i.id === params.id) : undefined;
  if (params.id && !active && params.q) {
    active = (await getInquiriesAction()).data.find((i) => i.id === params.id);
  }

  const filtered = !!(params.q || params.channel || params.days || params.status);
  const exportFrom = params.days ? vnDay(now - params.days * 86_400_000) : null;
  const statusTabs = [
    { value: null, label: "Tất cả", count: view.counts.all },
    ...INQUIRY_STATUSES.map((s) => ({
      value: s.value,
      label: s.label,
      count: view.counts[s.value],
    })),
  ];
  const rowHref = (i: Inquiry) => inquiryListHref(params, { id: i.id });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Yêu cầu tư vấn</h1>
        <InquiryExportButton
          status={params.status}
          from={exportFrom}
          disabled={view.total === 0}
        />
      </div>

      <section
        aria-label="Danh sách yêu cầu"
        className="@container flex min-w-0 flex-col gap-4 rounded-xl bg-card p-3 sm:p-6"
      >
        <nav aria-label="Lọc theo trạng thái" className="-m-1 overflow-x-auto p-1">
          <ul className="flex w-max gap-1">
            {statusTabs.map((t) => {
              const current = t.value === params.status;
              return (
                <li key={t.label}>
                  <Link
                    href={inquiryListHref(params, { status: t.value })}
                    scroll={false}
                    aria-current={current ? "page" : undefined}
                    className={cn(
                      buttonVariants({ variant: current ? "default" : "ghost", size: "sm" }),
                      FOCUS,
                    )}
                  >
                    {t.label}
                    <span
                      className={cn(
                        "font-mono text-xs tabular-nums",
                        current ? "opacity-70" : "text-muted-foreground",
                      )}
                    >
                      {t.count}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <InquiryFilters params={params} />

        {error ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Không tải được danh sách</EmptyTitle>
              <EmptyDescription>
                {error}. Tải lại trang, nếu vẫn lỗi hãy báo kỹ thuật.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : view.total === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {filtered ? "Không có yêu cầu khớp bộ lọc" : "Chưa có yêu cầu nào"}
              </EmptyTitle>
              <EmptyDescription>
                {filtered ? (
                  <Link href="/admin/inquiries" className={cn("underline underline-offset-4", FOCUS)}>
                    Bỏ mọi bộ lọc
                  </Link>
                ) : (
                  "Yêu cầu khách gửi từ website, Zalo, Messenger và hotline sẽ hiện ở đây."
                )}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <>
            {/* Khung hẹp (điện thoại, hoặc 820 khi Sidebar mở): mỗi yêu cầu hai dòng, không cuộn ngang. */}
            <ul className="flex flex-col @3xl:hidden" aria-label="Yêu cầu">
              {view.rows.map((i) => {
                const interest = interestOf(i);
                return (
                  <li key={i.id} className="border-b border-border last:border-0">
                    <Link
                      href={rowHref(i)}
                      scroll={false}
                      aria-current={i.id === params.id ? "true" : undefined}
                      className={cn(
                        "flex flex-col gap-1 rounded-lg px-2 py-3 hover:bg-muted aria-[current]:bg-muted",
                        FOCUS,
                      )}
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span className="truncate text-sm">{i.name || "Chưa có tên"}</span>
                        <InquiryStatusBadge status={i.status} />
                      </span>
                      <span className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                        <span className="truncate">
                          <span className="font-mono">{i.phone || "—"}</span>
                          {" · "}
                          {CHANNEL_LABEL[i.channel]}
                          {interest ? ` · ${interest}` : ""}
                        </span>
                        <span className="shrink-0 font-mono">
                          <When inquiry={i} now={now} />
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <Table className="hidden table-fixed @3xl:table">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-[28%] text-muted-foreground">Khách</TableHead>
                  <TableHead className="text-muted-foreground">Quan tâm</TableHead>
                  <TableHead className="w-24 text-muted-foreground">Kênh</TableHead>
                  <TableHead className="w-28 text-muted-foreground">Trạng thái</TableHead>
                  <TableHead className="w-28 text-right text-muted-foreground">Gửi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {view.rows.map((i) => {
                  const interest = interestOf(i);
                  const priority = computeLeadPriority(i);
                  return (
                    <TableRow
                      key={i.id}
                      data-state={i.id === params.id ? "selected" : undefined}
                      className="relative cursor-pointer"
                    >
                      <TableCell className="py-2.5">
                        {/* Link phủ cả hàng: bấm đâu trên hàng cũng mở chi tiết, Tab dừng một lần mỗi hàng. */}
                        <Link
                          href={rowHref(i)}
                          scroll={false}
                          className={cn(
                            "flex flex-col rounded-sm after:absolute after:inset-0 after:content-['']",
                            "focus-visible:after:rounded-lg focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-solid focus-visible:after:outline-focus focus-visible:outline-none",
                          )}
                        >
                          <span className="truncate">{i.name || "Chưa có tên"}</span>
                          <span className="truncate font-mono text-xs text-muted-foreground">
                            {i.phone || "—"}
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell className="py-2.5">
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate text-muted-foreground">
                            {LEAD_TYPE_LABEL[i.leadType]}
                            {interest ? ` · ${interest}` : ""}
                          </span>
                          {priority && (
                            <span className="shrink-0 rounded-full border border-border px-2 text-xs">
                              {priority.label}
                            </span>
                          )}
                        </span>
                      </TableCell>
                      <TableCell className="py-2.5 text-muted-foreground">
                        {CHANNEL_LABEL[i.channel]}
                      </TableCell>
                      <TableCell className="py-2.5">
                        <InquiryStatusBadge status={i.status} />
                      </TableCell>
                      <TableCell className="py-2.5 text-right font-mono text-xs whitespace-nowrap text-muted-foreground">
                        <When inquiry={i} now={now} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            <footer className="flex flex-col items-center gap-3 sm:flex-row sm:justify-between">
              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                {(view.page - 1) * PAGE_SIZE + 1}–{(view.page - 1) * PAGE_SIZE + view.rows.length} / {view.total}
              </p>
              {view.pageCount > 1 && (
                <Pagination aria-label="Chuyển trang" className="mx-0 w-auto">
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationPrevious
                        text="Trước"
                        aria-label="Trang trước"
                        href={inquiryListHref(params, { page: view.page - 1, id: null })}
                        aria-disabled={view.page === 1 || undefined}
                        className={cn(view.page === 1 && "pointer-events-none opacity-40")}
                      />
                    </PaginationItem>
                    {pageWindow(view.page, view.pageCount).map((p) => (
                      <PaginationItem key={p}>
                        <PaginationLink
                          href={inquiryListHref(params, { page: p, id: null })}
                          isActive={p === view.page}
                          aria-label={`Trang ${p}`}
                          className="font-mono"
                        >
                          {p}
                        </PaginationLink>
                      </PaginationItem>
                    ))}
                    <PaginationItem>
                      <PaginationNext
                        text="Sau"
                        aria-label="Trang sau"
                        href={inquiryListHref(params, { page: view.page + 1, id: null })}
                        aria-disabled={view.page === view.pageCount || undefined}
                        className={cn(view.page === view.pageCount && "pointer-events-none opacity-40")}
                      />
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              )}
            </footer>
          </>
        )}
      </section>

      {active && (
        <InquiryDetailSheet
          key={`${active.id}-${active.updatedAt}`}
          inquiry={active}
          closeHref={inquiryListHref(params, { id: null })}
        />
      )}
    </>
  );
}
