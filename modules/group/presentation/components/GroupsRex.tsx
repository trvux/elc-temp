import { PlusIcon } from "lucide-react";
import Link from "next/link";

import {
  buildGroupList,
  PAGE_SIZE,
  parseGroupListParams,
} from "@/modules/group/application/groupList";
import { getGroupsAction } from "@/modules/group/presentation/actions";
import { GroupFilters } from "@/modules/group/presentation/components/group-filters";
import { GroupTable } from "@/modules/group/presentation/components/group-table";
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
 * Nhóm danh mục (khuôn Danh sách CRUD: thanh lọc · bảng). Dữ liệu ít nên tải hết rồi lọc ở server Next.
 * Bấm dòng mở trang sửa riêng vì biểu mẫu dài (có bài viết).
 */
export async function GroupsRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseGroupListParams(await searchParams);
  const { data, error } = await getGroupsAction();
  const view = buildGroupList(data, params);
  const filtered = !!(params.q || params.show !== "all");

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Nhóm danh mục</h1>
        <Link href="/admin/group-categories/new" className={cn(buttonVariants({ size: "sm" }), FOCUS)}>
          <PlusIcon aria-hidden />
          Thêm nhóm
        </Link>
      </div>

      <section
        aria-label="Danh sách nhóm danh mục"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <GroupFilters params={params} counts={view.counts} />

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
                {filtered ? "Không có nhóm khớp bộ lọc" : "Chưa có nhóm"}
              </EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                  : "Thêm nhóm để gom các danh mục."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/group-categories"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <GroupTable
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
export function GroupsRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải nhóm danh mục">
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
