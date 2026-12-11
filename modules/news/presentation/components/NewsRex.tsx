import { PlusIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/shared/components/rex/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { Skeleton } from "@/shared/components/rex/ui/skeleton";
import { cn } from "@/shared/lib/utils";

import {
  buildNewsList,
  hasNewsFilter,
  PAGE_SIZE,
  parseNewsListParams,
} from "../../application/newsList";
import { getNewsAction } from "../actions";
import { NewsFilters } from "./news-filters";
import { NewsTable } from "./news-table";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Tin tức (khuôn Danh sách CRUD: thanh lọc · bảng). Dữ liệu ít nên tải hết rồi lọc ở server Next.
 * Bấm dòng mở trang sửa riêng vì biểu mẫu có nội dung bài viết.
 */
export async function NewsRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseNewsListParams(await searchParams);
  const { data, error } = await getNewsAction();
  const view = buildNewsList(data, params);
  const filtered = hasNewsFilter(params);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Tin tức</h1>
        <Link href="/admin/news/new" className={cn(buttonVariants({ size: "sm" }), FOCUS)}>
          <PlusIcon aria-hidden />
          Thêm tin tức
        </Link>
      </div>

      <section
        aria-label="Danh sách tin tức"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <NewsFilters params={params} counts={view.counts} />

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
              <EmptyTitle>{filtered ? "Không có bài khớp bộ lọc" : "Chưa có bài tin tức"}</EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                  : "Thêm bài viết đầu tiên để hiện ở trang Tin tức."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/news"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <NewsTable
            rows={view.rows}
            params={params}
            pagination={{
              page: view.page,
              pageCount: view.pageCount,
              pageSize: PAGE_SIZE,
              total: view.total,
            }}
          />
        )}
      </section>
    </>
  );
}

/** Đang tải: cùng khung với trang (tiêu đề, thanh lọc, các hàng) để không nhảy bố cục. */
export function NewsRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải tin tức">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-56" />
      </div>
      <div className="flex flex-col gap-6 rounded-xl bg-card p-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-56 max-w-full rounded-full" />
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
