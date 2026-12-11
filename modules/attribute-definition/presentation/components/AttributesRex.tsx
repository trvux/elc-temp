import { PlusIcon } from "lucide-react";
import Link from "next/link";

import {
  attributeListHref,
  buildAttributeList,
  NEW_ID,
  PAGE_SIZE,
  parseAttributeListParams,
} from "@/modules/attribute-definition/application/attributeList";
import { getAttributeDefinitionsAction } from "@/modules/attribute-definition/presentation/actions";
import { AttributeDetail } from "@/modules/attribute-definition/presentation/components/attribute-detail";
import { AttributeFilters } from "@/modules/attribute-definition/presentation/components/attribute-filters";
import { AttributeTable } from "@/modules/attribute-definition/presentation/components/attribute-table";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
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
 * Thuộc tính sản phẩm (khuôn Danh sách CRUD: thanh lọc · bảng · chi tiết).
 * Dữ liệu ít nên tải hết rồi lọc ở server Next. Chi tiết mở theo `?id=`, thêm mới theo `?id=moi`.
 */
export async function AttributesRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseAttributeListParams(await searchParams);
  const [{ data, error }, categoriesRes, user] = await Promise.all([
    getAttributeDefinitionsAction(),
    getCategoriesAction(),
    getCurrentUser(authRepo),
  ]);
  const categories = categoriesRes.data
    .map((c) => ({ id: c.id, name: c.name }))
    .sort((a, b) => a.name.localeCompare(b.name, "vi"));
  const view = buildAttributeList(data, params);
  const active =
    params.id && params.id !== NEW_ID ? data.find((d) => d.id === params.id) : undefined;
  const filtered = !!(params.q || params.categoryId);
  const detail = { categories, closeHref: attributeListHref(params, { id: null }) };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Thuộc tính sản phẩm</h1>
        <Link
          href={attributeListHref(params, { id: NEW_ID })}
          scroll={false}
          className={cn(buttonVariants({ size: "sm" }), FOCUS)}
        >
          <PlusIcon aria-hidden />
          Thêm thuộc tính
        </Link>
      </div>

      <section
        aria-label="Danh sách thuộc tính"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <AttributeFilters params={params} categories={categories} />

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
                {filtered ? "Không có thuộc tính khớp bộ lọc" : "Chưa có thuộc tính"}
              </EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                  : "Thêm thuộc tính (ví dụ Công suất làm lạnh) để nhập thông số cho sản phẩm."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/attribute-definitions"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <AttributeTable
            rows={view.rows}
            categories={categories}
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
        <AttributeDetail key={NEW_ID} definition={null} canDelete={false} {...detail} />
      )}
      {active && (
        <AttributeDetail
          key={active.id}
          definition={active}
          canDelete={canDeleteContent(user?.role ?? "")}
          {...detail}
        />
      )}
    </>
  );
}

/** Đang tải: cùng khung với trang (tiêu đề, thanh lọc, các hàng) để không nhảy bố cục. */
export function AttributesRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải thuộc tính">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-72" />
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
