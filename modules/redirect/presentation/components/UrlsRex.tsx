import {
  PAGE_SIZE,
  parseUrlListParams,
  STATUSES,
  type UrlTab,
  urlListHref,
} from "@/modules/redirect/application/urlList";
import { getUrlsAction } from "@/modules/redirect/presentation/url-actions";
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
import Link from "next/link";
import { redirect } from "next/navigation";

import { UrlDetail } from "./url-detail";
import { UrlFilters } from "./url-filters";
import { UrlTable } from "./url-table";

/**
 * Sổ đường dẫn (khuôn Danh sách CRUD: thanh lọc · bảng · chi tiết). Lọc, tìm, chia trang 50 dòng
 * đều ở API; trạng thái nằm trên URL. Chi tiết mở theo `?duong=`.
 */
export async function UrlsRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseUrlListParams(await searchParams);
  const { data, error } = await getUrlsAction({
    q: params.q || undefined,
    status: params.status === "all" || params.status === "noindex" ? undefined : params.status,
    noindex: params.status === "noindex",
    page: params.page,
  });
  const counts = { all: 0, noindex: data.noindex } as Record<UrlTab, number>;
  for (const s of STATUSES) {
    counts[s] = data.counts[s] ?? 0;
    counts.all += counts[s];
  }
  const active = params.path ? data.items.find((u) => u.path === params.path) : undefined;
  const filtered = !!(params.q || params.status !== "all");
  const pageCount = Math.max(1, Math.ceil(data.total / PAGE_SIZE));
  // Link cũ trỏ quá số trang (số dòng giảm): về trang cuối thay vì hiện "trống".
  if (!error && params.page > pageCount) redirect(urlListHref(params, { page: pageCount }));

  return (
    <>
      <div className="px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Đường dẫn</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Mọi địa chỉ website từng có và trạng thái hiện tại. Máy chủ web đọc sổ này; “Gỡ 410” chỉ
          ghi lại quyết định, vì địa chỉ không hoạt động và không chuyển hướng vốn đã trả 410.
        </p>
      </div>

      <section
        aria-label="Sổ đường dẫn"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <UrlFilters params={params} counts={counts} />

        {error ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Không tải được danh sách</EmptyTitle>
              <EmptyDescription>{error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : data.items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{filtered ? "Không có đường dẫn khớp bộ lọc" : "Chưa có đường dẫn"}</EmptyTitle>
              <EmptyDescription>
                {filtered ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá." : "Sổ trống."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/urls"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <UrlTable
            rows={data.items}
            params={params}
            pagination={{
              page: Math.min(params.page, pageCount),
              pageCount,
              pageSize: PAGE_SIZE,
              total: data.total,
            }}
          />
        )}
      </section>

      {active && <UrlDetail key={active.path} url={active} closeHref={urlListHref(params, { path: null })} />}
    </>
  );
}

/** Đang tải: cùng khung với trang để không nhảy bố cục. */
export function UrlsRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải đường dẫn">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-48" />
      </div>
      <div className="flex flex-col gap-6 rounded-xl bg-card p-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-96 max-w-full rounded-full" />
          <Skeleton className="h-9 w-full max-w-80" />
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
