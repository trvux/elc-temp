import { PlusIcon } from "lucide-react";
import Link from "next/link";

import {
  buildContactList,
  contactListHref,
  NEW_ID,
  PAGE_SIZE,
  parseContactListParams,
} from "@/modules/contact/application/contactList";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import { getContactsAction } from "@/modules/contact/presentation/actions";
import { ContactDetail } from "@/modules/contact/presentation/components/contact-detail";
import { ContactFilters } from "@/modules/contact/presentation/components/contact-filters";
import { ContactTable } from "@/modules/contact/presentation/components/contact-table";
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
 * Kênh liên hệ hiện trên website (khuôn Danh sách CRUD: thanh lọc · bảng · chi tiết).
 * Dữ liệu ít (vài dòng) nên tải hết rồi lọc ở server Next; mọi bộ lọc trên URL, ⌘K trỏ tới `?q=`.
 * Chi tiết mở theo `?id=`, thêm mới theo `?id=moi`.
 */
export async function ContactsRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseContactListParams(await searchParams);
  const [{ data, error }, user] = await Promise.all([getContactsAction(), getCurrentUser(authRepo)]);
  const canDelete = canDeleteContent(user?.role ?? "");
  const view = buildContactList(data, params);
  const active = params.id && params.id !== NEW_ID ? data.find((c) => c.id === params.id) : undefined;
  const filtered = !!(params.q || params.type || params.visibility);
  const closeHref = contactListHref(params, { id: null });

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Kênh liên hệ</h1>
        <Link
          href={contactListHref(params, { id: NEW_ID })}
          scroll={false}
          className={cn(buttonVariants({ size: "sm" }), FOCUS)}
        >
          <PlusIcon aria-hidden />
          Thêm kênh
        </Link>
      </div>

      <section
        aria-label="Danh sách kênh liên hệ"
        className="@container flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6"
      >
        <ContactFilters params={params} counts={view.counts} />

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
              <EmptyTitle>{filtered ? "Không có kênh khớp bộ lọc" : "Chưa có kênh liên hệ"}</EmptyTitle>
              <EmptyDescription>
                {filtered
                  ? "Thử bỏ bớt điều kiện lọc hoặc đổi từ khoá."
                  : "Thêm số điện thoại, Zalo, Messenger… để khách thấy ở đầu trang, chân trang và nút liên hệ."}
              </EmptyDescription>
            </EmptyHeader>
            {filtered && (
              <EmptyContent>
                <Link
                  href="/admin/contacts"
                  className={cn(buttonVariants({ variant: "secondary", size: "sm" }), FOCUS)}
                >
                  Bỏ mọi bộ lọc
                </Link>
              </EmptyContent>
            )}
          </Empty>
        ) : (
          <ContactTable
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

      {params.id === NEW_ID && <ContactDetail key={NEW_ID} contact={null} closeHref={closeHref} canDelete={false} />}
      {active && <ContactDetail key={active.id} contact={active} closeHref={closeHref} canDelete={canDelete} />}
    </>
  );
}

/** Đang tải: cùng khung với trang (tiêu đề, thanh lọc, các hàng) để không nhảy bố cục. */
export function ContactsRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải kênh liên hệ">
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
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
