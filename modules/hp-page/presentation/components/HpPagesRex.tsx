import { PlusIcon } from "lucide-react";
import Link from "next/link";

import {
  buildHpPageList,
  PAGE_SIZE,
  parseHpPageListParams,
} from "@/modules/hp-page/application/hpPageList";
import { getHpPagesAction } from "@/modules/hp-page/presentation/actions";
import { HpPageFilters } from "@/modules/hp-page/presentation/components/hp-page-filters";
import { HpPageTable } from "@/modules/hp-page/presentation/components/hp-page-table";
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

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Trang công suất (khuôn Danh sách CRUD: thanh tìm · bảng). Dữ liệu ít nên tải hết rồi lọc ở server Next.
 * Bấm dòng mở trang sửa riêng vì biểu mẫu dài (có bài viết).
 */
export async function HpPagesRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseHpPageListParams(await searchParams);
  const { data, error } = await getHpPagesAction();
  const view = buildHpPageList(data, params);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-normal tracking-tight">Trang công suất</h1>
          <p className="max-w-prose text-sm text-muted-foreground">
            Trang SEO theo mức công suất máy lạnh (ví dụ “Máy lạnh 1HP”), liệt kê sản phẩm trên mọi danh mục.
          </p>
        </div>
        <Link href="/admin/hp-pages/new" className={cn(buttonVariants({ size: "sm" }), FOCUS)}>
          <PlusIcon aria-hidden />
          Thêm trang
        </Link>
      </div>

      <section
        aria-label="Danh sách trang công suất"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <HpPageFilters params={params} />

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
              <EmptyTitle>{params.q ? "Không có trang khớp từ khoá" : "Chưa có trang công suất"}</EmptyTitle>
              <EmptyDescription>
                {params.q ? "Thử đổi từ khoá." : "Thêm trang để khách tìm máy theo công suất."}
              </EmptyDescription>
            </EmptyHeader>
            {params.q && (
              <EmptyContent>
                <Link
                  href="/admin/hp-pages"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                >
                  Xoá từ khoá
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <HpPageTable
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

/** Đang tải: cùng khung với trang (tiêu đề, ô tìm, các hàng) để không nhảy bố cục. */
export function HpPagesRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải trang công suất">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-56" />
      </div>
      <div className="flex flex-col gap-6 rounded-xl bg-card p-6">
        <Skeleton className="h-9 w-full max-w-md" />
        <div className="flex flex-col gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
