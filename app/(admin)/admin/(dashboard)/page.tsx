import Link from "next/link";

import { getDashboardStatsAction } from "@/modules/dashboard/presentation/actions";
import { PRODUCT_STATUS } from "@/modules/catalog/domain";
import { getProductsAction } from "@/modules/catalog/presentation/actions";
import { getInquiriesAction, INQUIRY_STATUSES } from "@/modules/inquiry";
import { getNewsAction } from "@/modules/news/presentation/actions";
import { getProjectsAdminAction } from "@/modules/project/presentation/actions";
import { BarList } from "@/shared/components/patterns/bar-list";
import { LinkRow } from "@/shared/components/patterns/link-row";
import { Pane } from "@/shared/components/patterns/pane";
import { Badge } from "@/shared/components/ui/badge";
import { buttonVariants } from "@/shared/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/shared/components/ui/empty";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/components/ui/table";

const SHOWN_INQUIRIES = 8;

const STATUS_LABEL = Object.fromEntries(INQUIRY_STATUSES.map((s) => [s.value, s.label]));

const LEAD_LABEL: Record<string, string> = {
  product: "Sản phẩm",
  service: "Dịch vụ",
  project: "Dự án",
  general: "Chung",
};

function waited(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (minutes < 60) return `${minutes} phút`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} giờ`;
  return `${Math.round(hours / 24)} ngày`;
}

export default async function AdminOverviewPage() {
  const [stats, inquiries, products, draftProjects, draftNews] = await Promise.all([
    getDashboardStatsAction(),
    getInquiriesAction({ status: "new" }),
    getProductsAction({ status: PRODUCT_STATUS.PUBLISHED }),
    getProjectsAdminAction({ isPublished: false }),
    getNewsAction({ isPublished: false }),
  ]);

  const counts = stats.data?.counts;
  const newInquiries = inquiries.data;

  const published = products.data;
  const noPrice = published.filter((p) => !p.displayPrice || p.displayPrice <= 0).length;
  const noImage = published.filter((p) => !p.images?.length).length;
  const health = [
    { label: "Sản phẩm đang bán chưa có giá", value: noPrice, href: "/admin/products" },
    { label: "Sản phẩm đang bán chưa có ảnh", value: noImage, href: "/admin/products" },
    { label: "Dự án nháp", value: draftProjects.data.length, href: "/admin/projects" },
    { label: "Tin tức nháp", value: draftNews.data.length, href: "/admin/news" },
  ].filter((h) => h.value > 0);

  const content = counts
    ? [
        { label: "Sản phẩm", value: counts.products, href: "/admin/products" },
        { label: "Danh mục", value: counts.categories, href: "/admin/categories" },
        { label: "Thương hiệu", value: counts.brands, href: "/admin/brands" },
        { label: "Dự án", value: counts.projects, href: "/admin/projects" },
        { label: "Dịch vụ", value: counts.services, href: "/admin/services" },
        { label: "Tin tức", value: counts.news, href: "/admin/news" },
        { label: "Trang tĩnh", value: counts.pages, href: "/admin/pages" },
        { label: "Liên hệ", value: counts.contacts, href: "/admin/contacts" },
        { label: "Chi nhánh", value: counts.branches, href: "/admin/branches" },
      ]
    : [];

  return (
    <>
      <h1 className="px-3 pt-2 pb-3 text-3xl font-normal tracking-tight">Tổng quan</h1>

      <div className="grid min-w-0 gap-1.5 min-[56rem]:grid-cols-3">
        <Pane
          className="min-[56rem]:col-span-2"
          title="Cần xử lý"
          description={
            newInquiries.length > 0
              ? `${newInquiries.length} yêu cầu tư vấn chưa xử lý, cũ nhất ở trên.`
              : "Không có yêu cầu tư vấn mới."
          }
          action={
            <Link href="/admin/inquiries" className={buttonVariants({ variant: "outline", size: "sm" })}>
              Xem tất cả
            </Link>
          }
        >
          {newInquiries.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Đã xử lý hết</EmptyTitle>
                <EmptyDescription>Yêu cầu mới sẽ hiện ở đây.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Khách</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Đã chờ</TableHead>
                  <TableHead>Trạng thái</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {[...newInquiries]
                  .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
                  .slice(0, SHOWN_INQUIRIES)
                  .map((i) => (
                    <TableRow key={i.id}>
                      <TableCell>
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate">{i.name}</span>
                          <span className="font-mono text-xs text-muted-foreground">{i.phone}</span>
                        </div>
                      </TableCell>
                      <TableCell>{LEAD_LABEL[i.leadType ?? "general"] ?? "Chung"}</TableCell>
                      <TableCell className="font-mono tabular-nums">{waited(i.createdAt)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{STATUS_LABEL[i.status] ?? i.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          )}
        </Pane>

        <Pane title="Cần bổ sung" description="Mục nào về 0 thì tự biến mất.">
          {health.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyTitle>Dữ liệu đầy đủ</EmptyTitle>
                <EmptyDescription>Không có mục nào cần bổ sung.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="flex flex-col">
              {health.map((h) => (
                <LinkRow key={h.label} href={h.href} label={h.label} value={h.value} />
              ))}
            </div>
          )}
        </Pane>
      </div>

      <Pane title="Nội dung">
        <div className="grid gap-x-6 sm:grid-cols-2 min-[56rem]:grid-cols-3">
          {content.map((c) => (
            <LinkRow key={c.label} href={c.href} label={c.label} value={c.value} />
          ))}
        </div>
      </Pane>

      {stats.data && stats.data.topViewedProducts.length > 0 && (
        <Pane title="Sản phẩm được xem nhiều" description="Theo lượt xem trang sản phẩm.">
          <BarList items={stats.data.topViewedProducts.slice(0, 8)} />
        </Pane>
      )}
    </>
  );
}
