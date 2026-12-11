import { PlusIcon } from "lucide-react";
import Link from "next/link";

import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { getGroupsAction } from "@/modules/group/presentation/actions";
import { getProjectTypesAction } from "@/modules/project-type/presentation/actions";
import { SERVICE_LINES, SERVICE_LINE_ORDER } from "@/modules/service/domain/line";
import { getServicesAction } from "@/modules/service/presentation/actions";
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
  buildProjectList,
  hasProjectFilter,
  PAGE_SIZE,
  parseProjectListParams,
} from "../../application/projectList";
import { getProjectsAdminAction } from "../actions";
import { ProjectFilters } from "./project-filters";
import { ProjectTable } from "./project-table";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Dự án (khuôn Danh sách CRUD: thanh lọc · bảng). Dữ liệu ít nên tải hết rồi lọc ở server Next.
 * Bấm dòng mở trang sửa riêng vì biểu mẫu dài (ảnh, số liệu công trình, bài viết).
 */
export async function ProjectsRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseProjectListParams(await searchParams);
  const [list, types, groups, categories, services] = await Promise.all([
    getProjectsAdminAction({ includeDeleted: false }),
    getProjectTypesAction(),
    getGroupsAction(),
    getCategoriesAction(),
    getServicesAction(),
  ]);
  const view = buildProjectList(list.data ?? [], params);
  const filtered = hasProjectFilter(params);

  const options = {
    types: (types.data ?? []).map((t) => ({ value: t.id, label: t.name })),
    groups: (groups.data ?? []).map((g) => ({ value: g.id, label: g.name })),
    // Chọn nhóm thì ô danh mục chỉ còn danh mục của nhóm đó.
    categories: (categories.data ?? [])
      .filter((c) => !params.group || c.groupId === params.group)
      .map((c) => ({ value: c.id, label: c.name })),
    lines: SERVICE_LINE_ORDER.map((l) => ({ value: l, label: SERVICE_LINES[l].label })),
    services: (services.data ?? [])
      .filter((s) => !params.line || s.line === params.line)
      .map((s) => ({ value: s.id, label: s.title })),
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Dự án</h1>
        <Link href="/admin/projects/new" className={cn(buttonVariants({ size: "sm" }), FOCUS)}>
          <PlusIcon aria-hidden />
          Thêm dự án
        </Link>
      </div>

      <section
        aria-label="Danh sách dự án"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <ProjectFilters params={params} counts={view.counts} options={options} />

        {list.error ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Không tải được danh sách</EmptyTitle>
              <EmptyDescription>{list.error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : view.total === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{filtered ? "Không có dự án khớp bộ lọc" : "Chưa có dự án"}</EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                  : "Thêm công trình đã thi công để khách xem."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/projects"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <ProjectTable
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
export function ProjectsRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải dự án">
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
