import Link from "next/link";

import { PRODUCT_STATUS } from "@/modules/catalog/domain";
import { getProductsAction } from "@/modules/catalog/presentation/actions";
import {
  dailyCounts,
  periodSummary,
  weeklyByChannel,
} from "@/modules/dashboard/application/inquiryTrends";
import { getDashboardStatsAction } from "@/modules/dashboard/presentation/actions";
import { CHANNEL_LABEL, getInquiriesAction } from "@/modules/inquiry";
import { getNewsAction } from "@/modules/news/presentation/actions";
import { getProjectsAdminAction } from "@/modules/project/presentation/actions";
import { AreaTrend } from "@/shared/components/patterns/area-trend";
import {
  DITHER_LABEL,
  DITHER_VARIANTS,
  type DitherVariant,
} from "@/shared/components/patterns/dither-variants";
import { HorizontalBars } from "@/shared/components/patterns/horizontal-bars";
import { LinkList } from "@/shared/components/patterns/link-list";
import { Pane } from "@/shared/components/patterns/pane";
import { StackedBars } from "@/shared/components/patterns/stacked-bars";
import { Badge } from "@/shared/components/ui/badge";
import { buttonVariants } from "@/shared/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/shared/components/ui/empty";
import { cn } from "@/shared/lib/utils";

const RANGES = [7, 30, 90, 365] as const;
const DEFAULT_RANGE = 30;
const SHOWN_INQUIRIES = 6;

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

export default async function AdminOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ ngay?: string; dither?: string }>;
}) {
  const { ngay, dither: ditherParam } = await searchParams;
  const parsed = Number(ngay);
  const chosen = (RANGES as readonly number[]).includes(parsed) ? parsed : null;
  const dither: DitherVariant = (DITHER_VARIANTS as readonly string[]).includes(
    ditherParam ?? "",
  )
    ? (ditherParam as DitherVariant)
    : "bayer";

  const [stats, allInquiries, products, draftProjects, draftNews] =
    await Promise.all([
      getDashboardStatsAction(),
      getInquiriesAction(),
      getProductsAction({ status: PRODUCT_STATUS.PUBLISHED }),
      getProjectsAdminAction({ isPublished: false }),
      getNewsAction({ isPublished: false }),
    ]);

  const rows = allInquiries.data;
  const pending = rows
    .filter((i) => i.status === "new")
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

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
  const href = (q: { ngay?: number; dither?: DitherVariant }) => {
    const p = new URLSearchParams();
    p.set("ngay", String(q.ngay ?? days));
    const dv = q.dither ?? dither;
    if (dv !== "bayer") p.set("dither", dv);
    return `/admin?${p}`;
  };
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
        { label: "Liên hệ", value: counts.contacts, href: "/admin/contacts" },
        { label: "Chi nhánh", value: counts.branches, href: "/admin/branches" },
      ]
    : [];

  const periodEmpty = period.current === 0;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Tổng quan</h1>
        <div className="flex flex-wrap items-center gap-3">
          {/* Tạm thời: để chủ dự án chọn kiểu dither, chốt xong thì bỏ. */}
          <nav
            aria-label="Kiểu dither"
            className="flex gap-1 rounded-full bg-card p-1"
          >
            {DITHER_VARIANTS.map((v) => (
              <Link
                key={v}
                href={href({ dither: v })}
                aria-current={v === dither ? "true" : undefined}
                className={cn(
                  buttonVariants({
                    variant: v === dither ? "secondary" : "ghost",
                    size: "sm",
                  }),
                )}
              >
                {DITHER_LABEL[v]}
              </Link>
            ))}
          </nav>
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

      <div className="grid min-w-0 gap-1.5 min-[56rem]:grid-cols-3">
        <Pane
          className="min-[56rem]:col-span-2"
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
              dither={dither}
            />
          )}
        </Pane>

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
                    <span className="truncate text-sm">{i.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {i.phone}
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
      </div>

      <div className="grid min-w-0 gap-1.5 min-[56rem]:grid-cols-3">
        <Pane
          className="min-[56rem]:col-span-2"
          title="Yêu cầu theo kênh"
          description={`${weeks} tuần gần nhất.`}
        >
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
              dither={dither}
            />
          )}
        </Pane>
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
      </div>

      <div className="grid min-w-0 gap-1.5 min-[56rem]:grid-cols-2">
        {stats.data && stats.data.topViewedProducts.length > 0 && (
          <Pane
            title="Sản phẩm được xem nhiều"
            description="Theo lượt xem trang sản phẩm."
          >
            <HorizontalBars
              label="Sản phẩm được xem nhiều nhất"
              unit="lượt xem"
              tone={3}
              dither={dither}
              items={stats.data.topViewedProducts.slice(0, 8)}
            />
          </Pane>
        )}
        {stats.data && stats.data.categoryDistribution.length > 0 && (
          <Pane
            title="Sản phẩm theo danh mục"
            description="8 danh mục nhiều sản phẩm nhất."
          >
            <HorizontalBars
              label="Số sản phẩm theo danh mục"
              unit="sản phẩm"
              tone={2}
              dither={dither}
              items={[...stats.data.categoryDistribution]
                .sort((a, b) => b.count - a.count)
                .slice(0, 8)}
            />
          </Pane>
        )}
      </div>

      <Pane title="Kho nội dung" description="Bấm để mở trang quản lý.">
        <LinkList label="Số lượng nội dung" columns={3} items={content} />
      </Pane>
    </>
  );
}
