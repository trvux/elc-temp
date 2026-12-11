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
  buildServiceList,
  hasServiceFilter,
  PAGE_SIZE,
  parseServiceListParams,
} from "../../application/serviceList";
import { getServicesAction } from "../actions";
import { ServiceFilters } from "./service-filters";
import { ServiceTable } from "./service-table";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Dịch vụ (khuôn Danh sách CRUD: thanh lọc · bảng). Dữ liệu ít nên tải hết rồi lọc ở server Next.
 * Bấm dòng mở trang sửa riêng vì biểu mẫu dài (ô khách điền, bài viết, FAQ).
 */
export async function ServicesRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseServiceListParams(await searchParams);
  const { data, error } = await getServicesAction();
  const view = buildServiceList(data ?? [], params);
  const filtered = hasServiceFilter(params);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Dịch vụ</h1>
        <Link href="/admin/services/new" className={cn(buttonVariants({ size: "sm" }), FOCUS)}>
          <PlusIcon aria-hidden />
          Thêm dịch vụ
        </Link>
      </div>

      <section
        aria-label="Danh sách dịch vụ"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <ServiceFilters params={params} counts={view.counts} />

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
              <EmptyTitle>{filtered ? "Không có dịch vụ khớp bộ lọc" : "Chưa có dịch vụ"}</EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                  : "Thêm dịch vụ để khách xem và nhắn Zalo báo giá."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/services"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <ServiceTable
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
export function ServicesRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải dịch vụ">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-40" />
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
