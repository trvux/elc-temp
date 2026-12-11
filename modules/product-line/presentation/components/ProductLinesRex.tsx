import { PlusIcon } from "lucide-react";
import Link from "next/link";

import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getBrandsAction } from "@/modules/brand/presentation/actions";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import {
  buildProductLineList,
  NEW_ID,
  PAGE_SIZE,
  parseProductLineListParams,
  productLineListHref,
} from "@/modules/product-line/application/productLineList";
import { getProductLinesAction } from "@/modules/product-line/presentation/actions";
import { ProductLineDetail } from "@/modules/product-line/presentation/components/product-line-detail";
import { ProductLineFilters } from "@/modules/product-line/presentation/components/product-line-filters";
import { ProductLineTable } from "@/modules/product-line/presentation/components/product-line-table";
import { buttonVariants } from "@/shared/components/rex/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { Skeleton } from "@/shared/components/rex/ui/skeleton";
import { canDeleteContent } from "@/shared/lib/admin-nav";
import { cn } from "@/shared/lib/utils";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Dòng sản phẩm theo thương hiệu (khuôn Danh sách CRUD: thanh lọc · bảng · chi tiết).
 * Dữ liệu ít nên tải hết rồi lọc ở server Next. Chi tiết mở theo `?id=`, thêm mới theo `?id=moi`.
 */
export async function ProductLinesRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseProductLineListParams(await searchParams);
  const [{ data, error }, brandsRes, categoriesRes, user] = await Promise.all([
    getProductLinesAction(),
    getBrandsAction(),
    getCategoriesAction(),
    getCurrentUser(authRepo),
  ]);
  const brands = brandsRes.data
    .map((b) => ({ id: b.id, name: b.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  const categories = categoriesRes.data.map((c) => ({ id: c.id, name: c.name }));
  const view = buildProductLineList(data, brands, params);
  const active =
    params.id && params.id !== NEW_ID ? data.find((l) => l.id === params.id) : undefined;
  const filtered = !!(params.q || params.brandId);
  const closeHref = productLineListHref(params, { id: null });
  const detail = { brands, categories, closeHref };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Dòng sản phẩm</h1>
        <Link
          href={productLineListHref(params, { id: NEW_ID })}
          scroll={false}
          className={cn(buttonVariants({ size: "sm" }), FOCUS)}
        >
          <PlusIcon aria-hidden />
          Thêm dòng
        </Link>
      </div>

      <section
        aria-label="Danh sách dòng sản phẩm"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <ProductLineFilters params={params} brands={brands} />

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
                {filtered ? "Không có dòng khớp bộ lọc" : "Chưa có dòng sản phẩm"}
              </EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                  : "Thêm dòng (ví dụ Daikin FTKZ) để gom sản phẩm theo phân khúc của hãng."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/product-lines"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <ProductLineTable
            rows={view.rows}
            brands={brands}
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

      {params.id === NEW_ID && (
        <ProductLineDetail key={NEW_ID} line={null} canDelete={false} {...detail} />
      )}
      {active && (
        <ProductLineDetail
          key={active.id}
          line={active}
          canDelete={canDeleteContent(user?.role ?? "")}
          {...detail}
        />
      )}
    </>
  );
}

/** Đang tải: cùng khung với trang (tiêu đề, thanh lọc, các hàng) để không nhảy bố cục. */
export function ProductLinesRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải dòng sản phẩm">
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
