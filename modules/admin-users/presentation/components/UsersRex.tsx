import Link from "next/link";

import { buildUserList, PAGE_SIZE, parseUserListParams, userListHref } from "@/modules/admin-users/application/userList";
import { getAdminUsersAction } from "@/modules/admin-users/presentation/actions";
import { buttonVariants } from "@/shared/components/rex/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/components/rex/ui/empty";
import { Skeleton } from "@/shared/components/rex/ui/skeleton";
import { cn } from "@/shared/lib/utils";

import { UserDetail } from "./user-detail";
import { UserFilters } from "./user-filters";
import { UserTable } from "./user-table";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Quản lý người dùng (khuôn Danh sách): thanh lọc · bảng · chi tiết `?id=`.
 * Mọi người tự tạo tài khoản bằng cách đăng nhập ở /login; đổi vai trò ở đây để cấp quyền vào trang quản trị.
 */
export async function UsersRex({
  searchParams,
  currentUserId,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  currentUserId: string;
}) {
  const params = parseUserListParams(await searchParams);
  const { data, error } = await getAdminUsersAction();
  const view = buildUserList(data, params);
  const active = params.id ? data.find((u) => u.id === params.id) : undefined;
  const filtered = !!(params.q || params.filter);
  const staff = data.filter((u) => u.role !== "member").length;
  const locked = data.filter((u) => u.status === "disabled").length;

  return (
    <>
      <div className="flex flex-col gap-1 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Quản lý người dùng</h1>
        {!error && (
          <p className="text-sm text-muted-foreground">
            {data.length} tài khoản, {staff} có quyền vào trang quản trị{locked > 0 && `, ${locked} đang khoá`}.
          </p>
        )}
      </div>

      <section aria-label="Danh sách người dùng" className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6">
        <UserFilters params={params} counts={view.counts} />
        {error ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Không tải được danh sách</EmptyTitle>
              <EmptyDescription>{error}. Thử lại; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Link href={userListHref(params)} className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}>
                Thử lại
              </Link>
            </EmptyContent>
          </Empty>
        ) : view.total === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>{filtered ? "Không có tài khoản khớp bộ lọc" : "Chưa có tài khoản nào"}</EmptyTitle>
              <EmptyDescription>
                {filtered ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá." : "Người đăng nhập ở /login sẽ hiện ở đây."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link href="/admin/users" className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}>
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <UserTable
            rows={view.rows}
            params={params}
            pagination={{ page: view.page, pageCount: view.pageCount, pageSize: PAGE_SIZE, total: view.total }}
          />
        )}
      </section>

      {active && (
        <UserDetail key={active.id} user={active} isSelf={active.id === currentUserId} closeHref={userListHref(params, { id: null })} />
      )}
    </>
  );
}

export function UsersRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải người dùng">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-72" />
      </div>
      <div className="flex flex-col gap-6 rounded-xl bg-card p-6">
        <div className="flex flex-col gap-3">
          <Skeleton className="h-8 w-96 max-w-full rounded-full" />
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
