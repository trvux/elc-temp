import Link from "next/link";

import { buildReviewList, PAGE_SIZE, parseReviewListParams, reviewListHref } from "@/modules/review/application/reviewList";
import { getAdminReviewsAction } from "@/modules/review/presentation/actions";
import { buttonVariants } from "@/shared/components/rex/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/components/rex/ui/empty";
import { Skeleton } from "@/shared/components/rex/ui/skeleton";
import { cn } from "@/shared/lib/utils";

import { ReviewDetail } from "./review-detail";
import { ReviewFilters } from "./review-filters";
import { ReviewTable } from "./review-table";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Đánh giá sản phẩm (khuôn Danh sách, chỉ đọc): thanh lọc · bảng · chi tiết `?id=`.
 * Tải hết rồi lọc ở server Next; mọi bộ lọc trên URL.
 */
export async function ReviewsRex({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = parseReviewListParams(await searchParams);
  const { data, error } = await getAdminReviewsAction();
  const view = buildReviewList(data, params);
  const active = params.id ? data.find((r) => r.id === params.id) : undefined;
  const filtered = !!(params.q || params.stars || params.visibility);

  return (
    <>
      <div className="flex flex-col gap-1 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Đánh giá sản phẩm</h1>
        {!error && (
          <p className="text-sm text-muted-foreground">
            {view.counts.all} đánh giá{view.counts.hidden > 0 && `, ${view.counts.hidden} đang ẩn`}.
          </p>
        )}
      </div>

      <section aria-label="Danh sách đánh giá" className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6">
        <ReviewFilters params={params} counts={view.counts} />
        {error ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Không tải được danh sách</EmptyTitle>
              <EmptyDescription>{error}. Thử lại; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Link href={reviewListHref(params)} className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}>
                Thử lại
              </Link>
            </EmptyContent>
          </Empty>
        ) : view.total === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{filtered ? "Không có đánh giá khớp bộ lọc" : "Chưa có đánh giá nào"}</EmptyTitle>
              <EmptyDescription>
                {filtered ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá." : "Đánh giá khách gửi từ trang sản phẩm sẽ hiện ở đây."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link href="/admin/reviews" className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}>
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <ReviewTable
            rows={view.rows}
            params={params}
            pagination={{ page: view.page, pageCount: view.pageCount, pageSize: PAGE_SIZE, total: view.total }}
          />
        )}
      </section>

      {active && <ReviewDetail key={active.id} review={active} closeHref={reviewListHref(params, { id: null })} />}
    </>
  );
}

export function ReviewsRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải đánh giá">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-64" />
      </div>
      <div className="flex flex-col gap-6 rounded-xl bg-card p-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-72 max-w-full rounded-full" />
          <Skeleton className="h-9 w-full max-w-md" />
        </div>
        <div className="flex flex-col gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
