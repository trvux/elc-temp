import Link from "next/link";

import {
  buildInquiryList,
  inquiryListHref,
  PAGE_SIZE,
  parseInquiryListParams,
} from "@/modules/inquiry/application/inquiryList";
import { getInquiriesAction } from "@/modules/inquiry";
import { InquiryDetail } from "@/modules/inquiry/presentation/components/inquiry-detail";
import { InquiryExportButton } from "@/modules/inquiry/presentation/components/inquiry-export-button";
import { InquiryFilters } from "@/modules/inquiry/presentation/components/inquiry-filters";
import { InquiryTable } from "@/modules/inquiry/presentation/components/inquiry-table";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/ui/empty";
import { buttonVariants } from "@/shared/components/ui/button";

export const metadata = { title: "Yêu cầu tư vấn" };

/** Giờ của lượt tải trang (trang server động, mỗi request một lần). */
function requestTime(): number {
  return Date.now();
}

/** Ngày bắt đầu kỳ theo lịch Việt Nam, dạng YYYY-MM-DD (cho API xuất Excel). */
function vnDay(ms: number): string {
  return new Date(ms + 7 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * Hộp thư yêu cầu (IA admin: bộ lọc trạng thái · danh sách · chi tiết + xuất Excel).
 * Mọi bộ lọc nằm trên URL; ô ⌘K trỏ tới `?q=`. Chi tiết mở theo `?id=`.
 */
export default async function InquiriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseInquiryListParams(await searchParams);
  const { data, error } = await getInquiriesAction(params.q ? { search: params.q } : undefined);
  const now = requestTime();
  const view = buildInquiryList(data, params, now);

  // Dòng đang mở không nằm trong kết quả tìm (mở từ link gửi kèm ?q=) thì tìm trong toàn bộ.
  let active = params.id ? data.find((i) => i.id === params.id) : undefined;
  if (params.id && !active && params.q) {
    active = (await getInquiriesAction()).data.find((i) => i.id === params.id);
  }

  const filtered = !!(params.q || params.channel || params.days || params.status);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Yêu cầu tư vấn</h1>
        <InquiryExportButton
          status={params.status}
          from={params.days ? vnDay(now - params.days * 86_400_000) : null}
          disabled={view.total === 0}
        />
      </div>

      <section
        aria-label="Danh sách yêu cầu"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <InquiryFilters params={params} counts={view.counts} />

        {error ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Không tải được danh sách</EmptyTitle>
              <EmptyDescription>{error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : view.total === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {filtered ? "Không có yêu cầu khớp bộ lọc" : "Chưa có yêu cầu nào"}
              </EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                  : "Yêu cầu khách gửi từ website, Zalo, Messenger và hotline sẽ hiện ở đây."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/inquiries"
                  className={buttonVariants({ variant: "secondary", size: "sm" })}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <InquiryTable
            rows={view.rows}
            params={params}
            now={now}
            pagination={{
              page: view.page,
              pageCount: view.pageCount,
              pageSize: PAGE_SIZE,
              total: view.total,
            }}
          />
        )}
      </section>

      {active && (
        <InquiryDetail
          key={`${active.id}-${active.updatedAt}`}
          inquiry={active}
          closeHref={inquiryListHref(params, { id: null })}
        />
      )}
    </>
  );
}
