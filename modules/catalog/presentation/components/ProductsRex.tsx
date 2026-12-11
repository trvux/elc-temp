import { PlusIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getBrandsAction } from "@/modules/brand/presentation/actions";
import {
  PAGE_SIZE,
  parseProductListParams,
  productListHref,
  STATUS_ORDER,
  toProductFilter,
} from "@/modules/catalog/application/productList";
import type { ProductStatus } from "@/modules/catalog/domain/constants";
import { countProductsAction, getProductsAction } from "@/modules/catalog/presentation/actions";
import { ProductFilters } from "@/modules/catalog/presentation/components/product-filters";
import { ProductTable } from "@/modules/catalog/presentation/components/product-table";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { buttonVariants } from "@/shared/components/rex/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { canWriteContent } from "@/shared/lib/admin-nav";
import { Skeleton } from "@/shared/components/rex/ui/skeleton";
import { cn } from "@/shared/lib/utils";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

const byName = (a: { label: string }, b: { label: string }) => a.label.localeCompare(b.label, "vi");

/**
 * Sản phẩm (khuôn Danh sách CRUD: thanh lọc · bảng · phân trang). Lọc, tìm, chia trang ở Go;
 * mọi bộ lọc trên URL, ⌘K trỏ tới `?q=` hoặc thẳng `/admin/products/[id]`.
 * Bấm một dòng mở trang sửa riêng (sản phẩm nhiều trường, không vừa Sheet).
 */
export async function ProductsRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseProductListParams(await searchParams);
  // Số trên pill trạng thái: cùng danh mục/hãng/từ khoá, bỏ trạng thái và trang.
  const scope = toProductFilter({ ...params, status: null, page: 1 });
  delete scope.limit;
  delete scope.offset;
  delete scope.sortBy;

  const [list, user, categories, brands, ...counted] = await Promise.all([
    getProductsAction(toProductFilter(params), { withAuth: true }),
    getCurrentUser(authRepo),
    getCategoriesAction(),
    getBrandsAction(),
    countProductsAction(scope, { withAuth: true }),
    ...STATUS_ORDER.map((status) => countProductsAction({ ...scope, status }, { withAuth: true })),
  ]);
  if (!user) redirect("/login");

  const pageCount = Math.max(1, Math.ceil(list.totalCount / PAGE_SIZE));
  // Trang vượt quá số trang (vừa lọc bớt, link cũ): về trang cuối.
  if (!list.error && params.page > pageCount) redirect(productListHref(params, { page: pageCount }));

  const counts = Object.fromEntries([
    ["all", counted[0]],
    ...STATUS_ORDER.map((s, i) => [s, counted[i + 1]]),
  ]) as Record<ProductStatus | "all", number | null>;
  const filtered = !!(params.q || params.status || params.category || params.brand);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Sản phẩm</h1>
        {canWriteContent(user.role) && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/products/da-xoa"
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "text-muted-foreground", FOCUS)}
            >
              <Trash2Icon aria-hidden />
              Đã xoá
            </Link>
            <Link href="/admin/products/new" className={cn(buttonVariants({ size: "sm" }), FOCUS)}>
              <PlusIcon aria-hidden />
              Thêm sản phẩm
            </Link>
          </div>
        )}
      </div>

      <section
        aria-label="Danh sách sản phẩm"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <ProductFilters
          params={params}
          counts={counts}
          categories={categories.data.map((c) => ({ value: c.id, label: c.name })).sort(byName)}
          brands={brands.data.map((b) => ({ value: b.id, label: b.name })).sort(byName)}
        />

        {list.error ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Không tải được danh sách</EmptyTitle>
              <EmptyDescription>{list.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : list.totalCount === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{filtered ? "Không có sản phẩm khớp bộ lọc" : "Chưa có sản phẩm"}</EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Thử bỏ bớt điều kiện lọc, hoặc tìm theo mã model (vd FTKB25)."
                  : "Thêm sản phẩm đầu tiên để khách thấy trên website."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/products"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <ProductTable
            rows={list.data}
            params={params}
            pagination={{ page: params.page, pageCount, pageSize: PAGE_SIZE, total: list.totalCount }}
          />
        )}
      </section>
    </>
  );
}

/** Đang tải: cùng khung với trang (tiêu đề, thanh lọc, các hàng) để không nhảy bố cục. */
export function ProductsRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải sản phẩm">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-56" />
      </div>
      <div className="flex flex-col gap-6 rounded-xl bg-card p-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-80 max-w-full rounded-full" />
          <Skeleton className="h-9 w-full max-w-md" />
        </div>
        <div className="flex flex-col gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
