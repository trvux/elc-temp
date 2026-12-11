import Link from "next/link";

import {
  buildSearchTermList,
  parseSearchTermParams,
  searchTermHref,
} from "@/modules/event/application/searchTermList";
import type { SearchTerm } from "@/modules/event/domain";
import { getSearchTermsAction } from "@/modules/event/presentation/search-terms-actions";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/components/rex/ui/empty";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/shared/components/rex/ui/item";
import { Skeleton } from "@/shared/components/rex/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/rex/ui/table";
import { cn } from "@/shared/lib/utils";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });

const num = "block text-right font-mono text-xs tabular-nums";

/**
 * Từ khoá khách gõ vào ô tìm sản phẩm (chỉ đọc). Bộ lọc là link thật (`?ra0=1`),
 * tải hết ≤ 200 dòng rồi lọc ở server Next nên số đếm hai nhóm luôn có.
 */
export async function SearchTermsRex({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseSearchTermParams(await searchParams);
  const { data, error } = await getSearchTermsAction(false);
  const view = buildSearchTermList(data, params);

  const tabs = [
    { label: "Tất cả", count: view.counts.all, zeroOnly: false },
    { label: "Có lần ra 0 kết quả", count: view.counts.zero, zeroOnly: true },
  ];

  return (
    <>
      <div className="px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Từ khoá tìm kiếm</h1>
      </div>

      <Pane
        title="Khách đã tìm gì"
        description="90 ngày qua, nhiều nhất 200 dòng. Ô tìm chỉ tìm trong trang đang xem, nên ra 0 không có nghĩa là shop không bán. Số điện thoại và email không được lưu."
        className="@container"
      >
        <nav aria-label="Lọc từ khoá" className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const active = t.zeroOnly === params.zeroOnly;
            return (
              <Link
                key={t.label}
                href={searchTermHref({ zeroOnly: t.zeroOnly })}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-sm",
                  active ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                  FOCUS,
                )}
              >
                {t.label}
                <span className="font-mono text-xs tabular-nums opacity-60">{t.count}</span>
              </Link>
            );
          })}
        </nav>

        {error ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>Không tải được từ khoá</EmptyTitle>
              <EmptyDescription>{error}. Tải lại trang; nếu vẫn lỗi, báo kỹ thuật.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : view.rows.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>
                {params.zeroOnly ? "Chưa có từ khoá nào ra 0 kết quả" : "Chưa có ai tìm"}
              </EmptyTitle>
              <EmptyDescription>
                Từ khoá khách gõ vào ô tìm sản phẩm sẽ hiện ở đây.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <SearchTermList rows={view.rows} />
        )}
      </Pane>
    </>
  );
}

const key = (t: SearchTerm) => `${t.term} ${t.pagePath}`;

/** Bảng khi khung rộng, `Item` xếp dọc khi khung hẹp (không cuộn ngang). */
function SearchTermList({ rows }: { rows: SearchTerm[] }) {
  return (
    <>
      <ItemGroup aria-label="Từ khoá tìm kiếm" className="gap-1 @3xl:hidden">
        {rows.map((t) => (
          <Item key={key(t)} size="sm" className="-mx-3 w-auto">
            <ItemContent className="min-w-0 gap-0.5">
              <ItemTitle className="w-full font-normal break-all">{t.term}</ItemTitle>
              <ItemDescription className="line-clamp-2">
                {t.searches} lần tìm · {t.zeroResults} lần ra 0 · {t.pagePath || "-"} ·{" "}
                {dateTime(t.lastAt)}
              </ItemDescription>
            </ItemContent>
          </Item>
        ))}
      </ItemGroup>

      <div className="-mx-6 hidden @3xl:block">
        <Table aria-label="Từ khoá tìm kiếm" className="table-fixed">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {[
                ["Từ khoá", undefined, ""],
                ["Tìm ở trang", 220, ""],
                ["Số lần tìm", 110, "text-right"],
                ["Lần ra 0", 100, "text-right"],
                ["Kết quả lần cuối", 140, "text-right"],
                ["Tìm lần cuối", 150, "text-right"],
              ].map(([h, w, align]) => (
                <TableHead
                  key={h as string}
                  style={{ width: w as number | undefined }}
                  className={cn(
                    "h-9 font-normal text-muted-foreground first:pl-6 last:pr-6",
                    align as string,
                  )}
                >
                  {h as string}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((t) => (
              <TableRow key={key(t)}>
                <TableCell className="py-3 pl-6">
                  <span className="block truncate" title={t.term}>
                    {t.term}
                  </span>
                </TableCell>
                <TableCell className="py-3">
                  <span className="block truncate font-mono text-xs text-muted-foreground">
                    {t.pagePath || "-"}
                  </span>
                </TableCell>
                <TableCell className="py-3">
                  <span className={num}>{t.searches}</span>
                </TableCell>
                <TableCell className="py-3">
                  <span className={num}>{t.zeroResults}</span>
                </TableCell>
                <TableCell className="py-3">
                  <span className={num}>{t.lastResults}</span>
                </TableCell>
                <TableCell className="py-3 pr-6">
                  <span className={cn(num, "text-muted-foreground")}>{dateTime(t.lastAt)}</span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}

/** Đang tải: cùng khung với trang để không nhảy bố cục. */
export function SearchTermsRexSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải từ khoá tìm kiếm">
      <div className="px-3 pt-2 pb-3">
        <Skeleton className="h-9 w-64" />
      </div>
      <div className="flex flex-col gap-4 rounded-xl bg-card p-6">
        <Skeleton className="h-8 w-80 max-w-full rounded-full" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
