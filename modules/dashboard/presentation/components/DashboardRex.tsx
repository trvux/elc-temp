import { Star } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";

import { PRODUCT_STATUS } from "@/modules/catalog/domain";
import { getProductsAction } from "@/modules/catalog/presentation/actions";
import { contactLines } from "@/modules/dashboard/application/contactLines";
import {
  dailyCounts,
  periodSummary,
  statusFunnel,
  weeklyByChannel,
} from "@/modules/dashboard/application/inquiryTrends";
import {
  PANE_ORDER_COOKIE,
  resolvePaneOrder,
} from "@/modules/dashboard/application/paneOrder";
import { getDashboardStatsAction } from "@/modules/dashboard/presentation/actions";
import { CHANNEL_LABEL, getInquiriesAction } from "@/modules/inquiry";
import { getNewsAction } from "@/modules/news/presentation/actions";
import { getProjectsAdminAction } from "@/modules/project/presentation/actions";
import { getAdminReviewsAction } from "@/modules/review/presentation/actions";
import { AreaTrend } from "@/shared/components/rex/patterns/area-trend";
import { FunnelSteps } from "@/shared/components/rex/patterns/funnel-steps";
import { HorizontalBars } from "@/shared/components/rex/patterns/horizontal-bars";
import { LinkList } from "@/shared/components/rex/patterns/link-list";
import { Pane } from "@/shared/components/rex/patterns/pane";
import {
  type SortablePaneItem,
  SortablePanes,
} from "@/shared/components/rex/patterns/sortable-panes";
import { StackedBars } from "@/shared/components/rex/patterns/stacked-bars";
import { Badge } from "@/shared/components/rex/ui/badge";
import { buttonVariants } from "@/shared/components/rex/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/rex/ui/empty";
import { cn } from "@/shared/lib/utils";

const RANGES = [7, 30, 90, 365] as const;
const DEFAULT_RANGE = 30;
const SHOWN_INQUIRIES = 6;
const SHOWN_REVIEWS = 5;
// Thứ tự mặc định của pane; người dùng kéo thả thì lưu thứ tự riêng vào cookie.
const DEFAULT_ORDER = [
  "yeu-cau-tu-van",
  "can-xu-ly",
  "yeu-cau-theo-kenh",
  "trang-thai-yeu-cau",
  "theo-danh-muc",
  "danh-gia-moi",
  "xem-nhieu",
  "can-bo-sung",
  "kho-noi-dung",
];

const LEAD_LABEL: Record<string, string> = {
  product: "Sản phẩm",
  service: "Dịch vụ",
  project: "Dự án",
  general: "Chung",
};

function waited(iso: string): string {
  const minutes = Math.max(
    0,
    Math.round((Date.now() - new Date(iso).getTime()) / 60000),
  );
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} giờ`;
  return `${Math.round(hours / 24)} ngày`;
}

const rangeLabel = (d: number) => (d === 365 ? "1 năm" : `${d} ngày`);

export async function DashboardRex({
  searchParams,
}: {
  searchParams: Promise<{ ngay?: string }>;
}) {
  const { ngay } = await searchParams;
  const parsed = Number(ngay);
  const chosen = (RANGES as readonly number[]).includes(parsed) ? parsed : null;

  const [
    stats,
    allInquiries,
    products,
    draftProjects,
    draftNews,
    reviews,
    cookieStore,
  ] = await Promise.all([
    getDashboardStatsAction(),
    getInquiriesAction(),
    getProductsAction({ status: PRODUCT_STATUS.PUBLISHED }),
    getProjectsAdminAction({ isPublished: false }),
    getNewsAction({ isPublished: false }),
    getAdminReviewsAction({ limit: 50 }),
    cookies(),
  ]);

  const rows = allInquiries.data;
  const pending = rows
    .filter((i) => i.status === "new")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  // Server component chạy một lần mỗi yêu cầu: lấy giờ hiện tại ở đây là đúng, không phải render lặp.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  // Chưa chọn kỳ: lấy kỳ ngắn nhất có dữ liệu, để mở trang ra không gặp biểu đồ trống.
  const days =
    chosen ??
    RANGES.find((r) => periodSummary(rows, r, now).current > 0) ??
    DEFAULT_RANGE;
  const period = periodSummary(rows, days, now);
  const delta = period.current - period.previous;
  const weeks = Math.min(26, Math.max(4, Math.ceil(days / 7)));
  const weekly = weeklyByChannel(rows, weeks, now);
  const weeklyTotal = weekly.reduce(
    (s, w) =>
      s +
      Object.values(w).reduce<number>(
        (a, v) => a + (typeof v === "number" ? v : 0),
        0,
      ),
    0,
  );
  const href = (q: { ngay: number }) => `/admin?ngay=${q.ngay}`;
  const channelKeys = Object.keys(
    CHANNEL_LABEL,
  ) as (keyof typeof CHANNEL_LABEL)[];

  const published = products.data;
  const health = [
    {
      label: "Sản phẩm đang bán chưa có giá",
      value: published.filter((p) => !p.displayPrice || p.displayPrice <= 0)
        .length,
      href: "/admin/products",
    },
    {
      label: "Sản phẩm đang bán chưa có ảnh",
      value: published.filter((p) => !p.images?.length).length,
      href: "/admin/products",
    },
    {
      label: "Dự án nháp",
      value: draftProjects.data.length,
      href: "/admin/projects",
    },
    {
      label: "Tin tức nháp",
      value: draftNews.data.length,
      href: "/admin/news",
    },
  ].filter((h) => h.value > 0);

  const counts = stats.data?.counts;
  const content = counts
    ? [
        { label: "Sản phẩm", value: counts.products, href: "/admin/products" },
        {
          label: "Danh mục",
          value: counts.categories,
          href: "/admin/categories",
        },
        { label: "Thương hiệu", value: counts.brands, href: "/admin/brands" },
        { label: "Dự án", value: counts.projects, href: "/admin/projects" },
        { label: "Dịch vụ", value: counts.services, href: "/admin/services" },
        { label: "Tin tức", value: counts.news, href: "/admin/news" },
        { label: "Trang tĩnh", value: counts.pages, href: "/admin/pages" },
        { label: "Kênh liên hệ", value: counts.contacts, href: "/admin/contacts" },
        { label: "Chi nhánh", value: counts.branches, href: "/admin/branches" },
      ]
    : [];

  const periodEmpty = period.current === 0;
  const funnel = statusFunnel(rows, days, now);
  const reviewRows = reviews.data;
  const reviewsPending = reviewRows.filter((r) => !r.isPublished).length;
  // Chờ duyệt lên trước, rồi sao thấp trước (cần trả lời sớm), rồi mới nhất.
  const reviewList = [...reviewRows]
    .sort(
      (a, b) =>
        Number(a.isPublished) - Number(b.isPublished) ||
        a.rating - b.rating ||
        b.createdAt.localeCompare(a.createdAt),
    )
    .slice(0, SHOWN_REVIEWS);
  const order = resolvePaneOrder(
    cookieStore.get(PANE_ORDER_COOKIE)?.value,
    DEFAULT_ORDER,
  );

  const hasTopViewed = !!stats.data && stats.data.topViewedProducts.length > 0;
  const panes: SortablePaneItem[] = [
    {
      id: "yeu-cau-tu-van",
      title: "Yêu cầu tư vấn",
      span: 2,
      node: (
        <Pane
          title="Yêu cầu tư vấn"
          description={`${rangeLabel(days)} gần nhất.`}
        >
          <dl className="grid grid-cols-3 gap-4">
            <div>
              <dt className="text-sm text-muted-foreground">Trong kỳ</dt>
              <dd className="font-mono text-3xl tabular-nums tracking-tight">
                {period.current}
              </dd>
              <dd className="text-xs text-muted-foreground">
                {delta >= 0 ? "+" : ""}
                {delta} so với kỳ trước
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Tỷ lệ chốt</dt>
              <dd className="font-mono text-3xl tabular-nums tracking-tight">
                {period.convertedRate === null
                  ? "–"
                  : `${Math.round(period.convertedRate * 100)}%`}
              </dd>
              <dd className="text-xs text-muted-foreground">
                Đã chốt / tổng trong kỳ
              </dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">Chưa xử lý</dt>
              <dd className="font-mono text-3xl tabular-nums tracking-tight">
                {pending.length}
              </dd>
              <dd className="text-xs text-muted-foreground">Mọi thời điểm</dd>
            </div>
          </dl>
          {periodEmpty ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>
                  Chưa có yêu cầu trong {rangeLabel(days)}
                </EmptyTitle>
                <EmptyDescription>
                  Chọn khoảng thời gian dài hơn để xem.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <AreaTrend
              label={`Yêu cầu tư vấn theo ngày, ${rangeLabel(days)} gần nhất`}
              data={dailyCounts(rows, days, now)}
            />
          )}
        </Pane>
      ),
    },
    {
      id: "can-xu-ly",
      title: "Cần xử lý",
      span: 1,
      node: (
        <Pane
          title="Cần xử lý"
          description={
            pending.length > 0
              ? "Chờ lâu nhất ở trên."
              : "Không có yêu cầu mới."
          }
          action={
            <Link
              href="/admin/inquiries"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Xem tất cả
            </Link>
          }
        >
          {pending.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Đã xử lý hết</EmptyTitle>
                <EmptyDescription>Yêu cầu mới sẽ hiện ở đây.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {pending.slice(0, SHOWN_INQUIRIES).map((i) => (
                <li
                  key={i.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm">{contactLines(i).title}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {contactLines(i).detail}
                    </span>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge variant="outline">
                      {LEAD_LABEL[i.leadType ?? "general"] ?? "Chung"}
                    </Badge>
                    <span className="font-mono text-xs text-muted-foreground">
                      chờ {waited(i.createdAt)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {pending.length > SHOWN_INQUIRIES && (
            <p className="text-xs text-muted-foreground">
              và {pending.length - SHOWN_INQUIRIES} yêu cầu nữa
            </p>
          )}
        </Pane>
      ),
    },
    {
      id: "yeu-cau-theo-kenh",
      title: "Yêu cầu theo kênh",
      span: 2,
      node: (
        <Pane title="Yêu cầu theo kênh" description={`${weeks} tuần gần nhất.`}>
          {weeklyTotal === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Chưa có yêu cầu trong {weeks} tuần</EmptyTitle>
                <EmptyDescription>
                  Chọn khoảng thời gian dài hơn để xem.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <StackedBars
              label={`Yêu cầu tư vấn theo kênh, ${weeks} tuần gần nhất`}
              data={weekly}
              series={channelKeys.map((key) => ({
                key,
                label: CHANNEL_LABEL[key],
              }))}
            />
          )}
        </Pane>
      ),
    },
    {
      id: "trang-thai-yeu-cau",
      title: "Trạng thái yêu cầu",
      span: 1,
      node: (
        <Pane
          title="Trạng thái yêu cầu"
          description={`Yêu cầu tạo trong ${rangeLabel(days)}, theo bước xử lý.`}
        >
          {periodEmpty ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>
                  Chưa có yêu cầu trong {rangeLabel(days)}
                </EmptyTitle>
                <EmptyDescription>
                  Chọn khoảng thời gian dài hơn để xem.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <FunnelSteps label="Số yêu cầu theo trạng thái" steps={funnel} />
          )}
        </Pane>
      ),
    },
    {
      id: "danh-gia-moi",
      title: "Đánh giá mới",
      span: 1,
      node: (
        <Pane
          title="Đánh giá mới"
          description={
            reviewsPending > 0
              ? `${reviewsPending} đánh giá chờ duyệt.`
              : "Chờ duyệt và sao thấp ở trên."
          }
          action={
            <Link
              href="/admin/reviews"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Xem tất cả
            </Link>
          }
        >
          {reviewList.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Chưa có đánh giá</EmptyTitle>
                <EmptyDescription>
                  Đánh giá của khách sẽ hiện ở đây.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {reviewList.map((r) => (
                <li
                  key={r.id}
                  className="flex flex-col gap-1 py-2.5 first:pt-0"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-sm">{r.reviewerName}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      {!r.isPublished && (
                        <Badge variant="outline">Chờ duyệt</Badge>
                      )}
                      <span
                        className="flex items-center gap-1 font-mono text-xs tabular-nums"
                        aria-label={`${r.rating} trên 5 sao`}
                      >
                        <Star
                          aria-hidden="true"
                          className="size-3.5 fill-current text-chart-4"
                        />
                        {r.rating}/5
                      </span>
                    </span>
                  </div>
                  {r.comment && (
                    <p className="line-clamp-2 text-sm text-muted-foreground">
                      {r.comment}
                    </p>
                  )}
                  {r.productName && (
                    <p className="truncate text-xs text-muted-foreground">
                      {r.productName}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Pane>
      ),
    },
    {
      id: "can-bo-sung",
      title: "Cần bổ sung",
      // Thiếu pane "xem nhiều" để đi cặp thì trải hết hàng, không để lỗ trống.
      span: hasTopViewed ? 1 : 3,
      node: (
        <Pane title="Cần bổ sung" description="Mục về 0 thì tự ẩn.">
          {health.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Dữ liệu đầy đủ</EmptyTitle>
                <EmptyDescription>
                  Không có mục nào cần bổ sung.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <LinkList label="Việc cần bổ sung" items={health} />
          )}
        </Pane>
      ),
    },
    ...(stats.data && stats.data.topViewedProducts.length > 0
      ? [
          {
            id: "xem-nhieu",
            title: "Sản phẩm được xem nhiều",
            span: 2 as const,
            node: (
              <Pane
                title="Sản phẩm được xem nhiều"
                description="Theo lượt xem trang sản phẩm."
              >
                <HorizontalBars
                  label="Sản phẩm được xem nhiều nhất"
                  unit="lượt xem"
                  tone={3}

                  items={stats.data.topViewedProducts.slice(0, 8)}
                />
              </Pane>
            ),
          },
        ]
      : []),
    ...(stats.data && stats.data.categoryDistribution.length > 0
      ? [
          {
            id: "theo-danh-muc",
            title: "Sản phẩm theo danh mục",
            span: 2 as const,
            node: (
              <Pane
                title="Sản phẩm theo danh mục"
                description="8 danh mục nhiều sản phẩm nhất."
              >
                <HorizontalBars
                  label="Số sản phẩm theo danh mục"
                  unit="sản phẩm"
                  tone={2}

                  items={[...stats.data.categoryDistribution]
                    .sort((a, b) => b.count - a.count)
                    .slice(0, 8)}
                />
              </Pane>
            ),
          },
        ]
      : []),
    {
      id: "kho-noi-dung",
      title: "Kho nội dung",
      span: 3,
      node: (
        <Pane title="Kho nội dung" description="Bấm để mở trang quản lý.">
          <LinkList label="Số lượng nội dung" columns={3} items={content} />
        </Pane>
      ),
    },
  ];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Tổng quan</h1>
        <div className="flex flex-wrap items-center gap-3">
          <nav aria-label="Khoảng thời gian" className="flex gap-1">
            {RANGES.map((r) => (
              <Link
                key={r}
                href={href({ ngay: r })}
                aria-current={r === days ? "true" : undefined}
                className={cn(
                  buttonVariants({
                    variant: r === days ? "default" : "ghost",
                    size: "sm",
                  }),
                )}
              >
                {rangeLabel(r)}
              </Link>
            ))}
          </nav>
        </div>
      </div>

      <SortablePanes
        key={order.join(",")}
        items={panes}
        initialOrder={order}
        defaultOrder={DEFAULT_ORDER}
        cookieName={PANE_ORDER_COOKIE}
      />
    </>
  );
}
