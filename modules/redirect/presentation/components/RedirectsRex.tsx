import { PlusIcon } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import {
  NEW_ID,
  PAGE_SIZE,
  parseRedirectListParams,
  redirectListHref,
} from "@/modules/redirect/application/redirectList";
import {
  getDraftAction,
  getRedirectsAction,
  getVersionsAction,
} from "@/modules/redirect/presentation/actions";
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

import { DraftPanel } from "./draft-panel";
import { RedirectDetail } from "./redirect-detail";
import { RedirectFilters } from "./redirect-filters";
import { RedirectTable } from "./redirect-table";
import { VersionList } from "./version-list";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Chuyển hướng (khuôn Danh sách CRUD: thanh lọc · bảng · chi tiết) cộng khung Nháp và tab Phiên bản.
 * Lọc, tìm, chia trang 50 dòng ở API; trạng thái nằm trên URL. Chi tiết mở theo `?id=`, thêm mới `?id=moi`.
 * Sửa tay chỉ vào nháp; đưa lên (có xem trước) mới tạo phiên bản.
 */
export async function RedirectsRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseRedirectListParams(await searchParams);
  const versions = params.tab === "versions";
  const [list, draftRes, versionRes] = await Promise.all([
    versions
      ? Promise.resolve(null)
      : getRedirectsAction({
          q: params.q || undefined,
          source: params.source ?? undefined,
          limit: PAGE_SIZE,
          offset: (params.page - 1) * PAGE_SIZE,
        }),
    getDraftAction(),
    versions ? getVersionsAction() : Promise.resolve(null),
  ]);
  const drafts = draftRes.data ?? [];
  const draftByPath = new Map(drafts.map((d) => [d.fromPath, d]));
  const items = list?.data.items ?? [];
  const total = list?.data.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  // Link cũ trỏ quá số trang (số dòng giảm): về trang cuối thay vì hiện "trống".
  if (list && !list.error && params.page > pageCount) {
    redirect(redirectListHref(params, { page: pageCount }));
  }
  const active = params.id && params.id !== NEW_ID ? items.find((r) => r.id === params.id) : undefined;
  const filtered = !!(params.q || params.source);
  const closeHref = redirectListHref(params, { id: null });

  const tabs = [
    { label: "Chuyển hướng", tab: "list" as const },
    { label: "Phiên bản", tab: "versions" as const },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <div className="flex max-w-2xl flex-col gap-1">
          <h1 className="text-3xl font-normal tracking-tight">Chuyển hướng</h1>
          <p className="text-sm text-muted-foreground">
            Khi một trang đổi địa chỉ, khách và Google được chuyển sang địa chỉ mới (mã 308, Google coi
            như 301). Thêm, sửa, xoá ở đây được lưu vào nháp; bấm Đưa lên mới có hiệu lực, và mỗi lần
            đưa lên là một phiên bản khôi phục được. Đổi slug của bài, sản phẩm, dịch vụ… tự tạo
            chuyển hướng, có hiệu lực ngay.
          </p>
        </div>
        <Link
          href={redirectListHref(params, { tab: "list", id: NEW_ID })}
          scroll={false}
          className={cn(buttonVariants({ size: "sm" }), FOCUS)}
        >
          <PlusIcon aria-hidden />
          Thêm chuyển hướng
        </Link>
      </div>

      <div className="@container">
        <DraftPanel drafts={drafts} />

        <section
          aria-label={versions ? "Các phiên bản" : "Danh sách chuyển hướng"}
          className="flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
        >
          <nav aria-label="Chọn phần" className="flex flex-wrap gap-2">
            {tabs.map((t) => {
              const on = t.tab === params.tab;
              return (
                <Link
                  key={t.tab}
                  href={redirectListHref({ ...params, tab: t.tab }, { id: null, page: 1 })}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "inline-flex h-8 items-center rounded-full px-3.5 text-sm",
                    on ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                    FOCUS,
                  )}
                >
                  {t.label}
                </Link>
              );
            })}
          </nav>

          {versions ? (
            versionRes?.error ? (
              <p role="alert" className="text-sm text-destructive">
                {versionRes.error}
              </p>
            ) : (
              <VersionList versions={versionRes?.data?.items ?? []} />
            )
          ) : (
            <>
              <RedirectFilters params={params} />
              {list?.error ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>Không tải được danh sách</EmptyTitle>
                    <EmptyDescription>
                      {list.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.
                    </EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : items.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>
                      {filtered ? "Không có chuyển hướng khớp bộ lọc" : "Chưa có chuyển hướng"}
                    </EmptyTitle>
                    <EmptyDescription>
                      {filtered
                        ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                        : "Thêm chuyển hướng khi một trang đổi địa chỉ."}
                    </EmptyDescription>
                  </EmptyHeader>
                  {filtered && (
                    <EmptyContent>
                      <Link
                        href="/admin/redirects"
                        className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                      >
                        Bỏ mọi bộ lọc
                      </Link>
                    </EmptyContent>
                  )}
                </Empty>
              ) : (
                <RedirectTable
                  rows={items.map((r) => ({ redirect: r, draft: draftByPath.get(r.fromPath) }))}
                  params={params}
                  pagination={{ page: params.page, pageCount, pageSize: PAGE_SIZE, total }}
                />
              )}
            </>
          )}
        </section>
      </div>

      {!versions && params.id === NEW_ID && (
        <RedirectDetail key={NEW_ID} redirect={null} closeHref={closeHref} />
      )}
      {!versions && active && (
        <RedirectDetail
          key={active.id}
          redirect={active}
          draft={draftByPath.get(active.fromPath)}
          closeHref={closeHref}
        />
      )}
    </>
  );
}

/** Đang tải: cùng khung với trang để không nhảy bố cục. */
export function RedirectsRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải chuyển hướng">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-56" />
      </div>
      <div className="flex flex-col gap-6 rounded-xl bg-card p-6">
        <Skeleton className="h-8 w-60 rounded-full" />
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
