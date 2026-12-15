import { Fragment } from "react";

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/shared/components/rex/ui/breadcrumb";
import { BASE_URL, toJsonLdHtml } from "@/shared/lib/seo-schema";

type Step = { label: string; href?: string };

/**
 * Đường dẫn trang của dịch vụ (FE mới): cùng dữ liệu BreadcrumbList với bản cũ, bước cuối là trang hiện tại.
 * GAP: chưa có pattern Breadcrumb trong patterns/ (brief IA ghi "đang ở PR #143"); dựng tạm trên ui/breadcrumb.
 */
export function ServiceBreadcrumbs({ items }: { items: Step[] }) {
  const steps: Step[] = [{ label: "Trang chủ", href: "/" }, ...items];
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: steps.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.label, ...(s.href ? { item: `${BASE_URL}${s.href}` } : {}) })),
  };
  return (
    <>
      <Breadcrumb aria-label="Đường dẫn trang">
        <BreadcrumbList className="flex-nowrap gap-2">
          {steps.map((step, i) => {
            const last = i === steps.length - 1;
            return (
              <Fragment key={step.label}>
                <BreadcrumbItem className={last ? "min-w-0" : "shrink-0"}>
                  {last || !step.href ? (
                    <BreadcrumbPage className="block truncate">{step.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink href={step.href}>{step.label}</BreadcrumbLink>
                  )}
                </BreadcrumbItem>
                {!last && <BreadcrumbSeparator className="shrink-0" />}
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLdHtml(schema) }} />
    </>
  );
}
