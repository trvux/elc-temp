import { PlusIcon } from "lucide-react";
import Link from "next/link";

import {
  buildCategoryList,
  PAGE_SIZE,
  parseCategoryListParams,
} from "@/modules/category/application/categoryList";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { CategoryFilters } from "@/modules/category/presentation/components/category-filters";
import { CategoryTable } from "@/modules/category/presentation/components/category-table";
import { getGroupsAction } from "@/modules/group/presentation/actions";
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
 * Danh mục (khuôn Danh sách CRUD: thanh lọc · bảng). Dữ liệu ít nên tải hết rồi lọc ở server Next.
 * Bấm dòng mở trang sửa riêng vì biểu mẫu dài (có bài viết).
 */
export async function CategoriesRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseCategoryListParams(await searchParams);
  const [{ data, error }, groups] = await Promise.all([getCategoriesAction(), getGroupsAction()]);
  const view = buildCategoryList(data, params);
  const filtered = !!(params.q || params.group || params.show !== "all");

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Danh mục</h1>
        <Link href="/admin/categories/new" className={cn(buttonVariants({ size: "sm" }), FOCUS)}>
          <PlusIcon aria-hidden />
          Thêm danh mục
        </Link>
      </div>

      <section
        aria-label="Danh sách danh mục"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <CategoryFilters
          params={params}
          counts={view.counts}
          groups={groups.data.map((g) => ({ value: g.id, label: g.name }))}
        />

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
                {filtered ? "Không có danh mục khớp bộ lọc" : "Chưa có danh mục"}
              </EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                  : "Thêm danh mục trước khi thêm sản phẩm."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/categories"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <CategoryTable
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
export function CategoriesRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải danh mục">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-56" />
      </div>
      <div className="flex flex-col gap-6 rounded-xl bg-card p-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-52 max-w-full rounded-full" />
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
