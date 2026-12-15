import Image from "next/image";

import { TrackView } from "@/modules/event";
import type { FAQ } from "@/modules/faq/domain/types";
import { LeadForm } from "@/modules/inquiry/presentation/components/LeadForm";
import { SERVICE_LINES } from "@/modules/service/domain/line";
import type { ServiceWithRelations } from "@/modules/service/domain/types";
import { ServiceZaloButton } from "@/modules/service/presentation/components/ServiceZaloButton";
import { ServiceDirectorCard } from "@/modules/service/presentation/components/public/ServiceDirectorCard";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { ServiceCardRex } from "@/shared/components/rex/service/service-card-rex";
import { ServiceHead } from "@/shared/components/rex/service/service-head";
import { BASE_URL, SEOSchema, toJsonLdHtml } from "@/shared/lib/seo-schema";

/**
 * /dich-vu/[slug] giao diện mới (elc-temp#115). Chỉ trình bày: JSON-LD, TrackView, nút Zalo, form giữ như bản cũ.
 * `children` là phần bài viết đã render ở server (PreviewContent), page truyền vào.
 */
export function ServiceDetailRex({
  service,
  faqs,
  related,
  children,
}: {
  service: ServiceWithRelations;
  faqs: FAQ[];
  related: ServiceWithRelations[];
  children?: React.ReactNode;
}) {
  const image = service.images?.[0];
  const imageAlt = image?.alt?.trim() || `${service.title} - Điện máy ELC`;
  const imageCaption = image?.caption?.trim();
  const pageUrl = `${BASE_URL}/dich-vu/${service.slug}`;
  const imageUrl = image ? (image.url.startsWith("/") ? `${BASE_URL}${image.url}` : image.url) : undefined;
  const updatedAt = new Date(service.updatedAt);
  const hasUpdatedAt = !Number.isNaN(updatedAt.getTime());
  const lineInfo = SERVICE_LINES[service.line];
  const facts = service.labels ?? [];
  const hasBrief = service.briefPrompts.length > 0;

  const jsonLd = [
    SEOSchema.getWebPage({
      name: service.metaTitle || service.title,
      url: pageUrl,
      description: service.metaDescription || service.description,
      datePublished: service.createdAt,
      dateModified: service.updatedAt,
      imageUrl,
      aboutId: `${pageUrl}#service`,
    }),
    SEOSchema.getService({
      title: service.title,
      slug: service.slug,
      metaDescription: service.metaDescription,
      description: service.description,
      image: imageUrl ? { url: imageUrl, alt: imageAlt, caption: imageCaption } : null,
    }),
    ...(faqs.length > 0 ? [SEOSchema.getFAQPage(faqs)] : []),
  ];

  const actions = (placement: "detail-hero" | "detail-closing") => (
    <>
      <ServiceZaloButton id={service.id} title={service.title} slug={service.slug} line={service.line} briefPrompts={service.briefPrompts} placement={placement} size="lg" />
      <LeadForm serviceId={service.id} entityName={service.title} entityKind="service" triggerLabel="Yêu cầu tư vấn" triggerVariant="ghost" showIcon={false} />
    </>
  );

  return (
    <main data-surface="marketing" className="flex flex-col gap-1.5 p-1.5">
      <TrackView entityType="service" entityId={service.id} entityName={service.title} />
      {jsonLd.map((schema, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", ...schema }) }} />
      ))}

      <ServiceHead crumbs={[{ label: "Dịch vụ", href: "/dich-vu" }, { label: service.title }]} eyebrow={lineInfo.label} title={service.title} description={service.description}>
        {actions("detail-hero")}
      </ServiceHead>

      {image && (
        <figure className="min-w-0 rounded-xl bg-pane p-1.5">
          <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
            <Image src={image.url} alt={imageAlt} fill priority className="object-cover" sizes="(min-width: 64rem) 64rem, 100vw" />
          </div>
          {imageCaption && <figcaption className="px-3 py-2 text-center text-sm text-muted-foreground">{imageCaption}</figcaption>}
        </figure>
      )}

      {facts.length > 0 && (
        <Pane title="Kèm theo dịch vụ">
          <ul className="grid gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {facts.map((fact) => (
              <li key={fact} className="rounded-lg bg-background px-4 py-3 text-sm">{fact}</li>
            ))}
          </ul>
        </Pane>
      )}

      {children && (
        <Pane title="Chi tiết dịch vụ">
          <div className="max-w-3xl">{children}</div>
          {hasUpdatedAt && (
            <p className="text-sm text-muted-foreground">
              Cập nhật lần cuối:{" "}
              <time dateTime={updatedAt.toISOString()}>{new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }).format(updatedAt)}</time>
            </p>
          )}
        </Pane>
      )}

      {faqs.length > 0 && (
        <Pane title="Câu hỏi thường gặp">
          <div className="flex max-w-3xl flex-col gap-1.5">
            {faqs.map((faq) => (
              <details key={faq.id} className="group rounded-lg bg-background px-4 py-3">
                <summary className="cursor-pointer text-sm marker:content-none focus-visible:outline-2 focus-visible:outline-ring">{faq.question}</summary>
                <p className="mt-2 text-sm whitespace-pre-line text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </Pane>
      )}

      <Pane title={hasBrief ? lineInfo.briefHeading : "Nhắn Zalo để được tư vấn và báo giá"} description="Bấm nút bên dưới, nội dung được soạn sẵn, bạn chỉ cần điền và gửi trong Zalo.">
        {hasBrief && (
          <ul className="flex max-w-md flex-col gap-1 text-sm">
            {service.briefPrompts.map((prompt) => (
              <li key={prompt} className="rounded-lg bg-background px-4 py-2">{prompt}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-3">{actions("detail-closing")}</div>
      </Pane>

      <Pane title="Người đại diện ELC">
        <ServiceDirectorCard />
      </Pane>

      {related.length > 0 && (
        <Pane title="Dịch vụ liên quan">
          <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <li key={item.id} className="flex min-w-0 flex-col">
                <ServiceCardRex service={item} placement="related-card" />
              </li>
            ))}
          </ul>
        </Pane>
      )}
    </main>
  );
}
