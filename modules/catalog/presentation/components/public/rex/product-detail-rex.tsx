// Máy chủ: lấy dữ liệu (dùng chung với bản cũ) rồi giao cho phần trình bày. Sự kiện xem trang và JSON-LD giữ như bản cũ.
import { notFound } from "next/navigation"

import type { ProductWithRelations } from "@/modules/catalog/domain"
import { buildProductSchema, loadProductDetail } from "@/modules/catalog/presentation/product-detail-data"
import { TrackView } from "@/modules/event"
import { getServicesAction } from "@/modules/service/presentation/actions"
import { SERVICE_LINE_ORDER } from "@/modules/service/domain/line"
import { PreviewContent } from "@/shared/components/organisms/layout/user/preview-content"
import { BASE_URL, SEOSchema, toJsonLdHtml } from "@/shared/lib/seo-schema"
import { ProductDetailView } from "./product-detail-view"

export async function ProductDetailRex({ product }: { product: ProductWithRelations }) {
  const category = product.category
  if (!category) notFound()
  const [data, { data: published }] = await Promise.all([loadProductDetail(product), getServicesAction({ isPublished: true })])
  const services = published
    .filter((s) => s.categoryIds.includes(category.id))
    .sort((a, b) => SERVICE_LINE_ORDER.indexOf(a.line) - SERVICE_LINE_ORDER.indexOf(b.line) || a.orderIndex - b.orderIndex)
    .slice(0, 3)
  const shareUrl = `${BASE_URL}/san-pham/${product.slug}`
  const crumbs = [["Trang chủ", "/"], ["Sản phẩm", "/san-pham"], [category.name, `/san-pham/${category.slug}`], [product.name, `/san-pham/${product.slug}`]]
  const jsonLd = [
    buildProductSchema(product, data),
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: crumbs.map(([name, href], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${BASE_URL}${href}` })) },
    ...(data.faqs.length ? [{ "@context": "https://schema.org", ...SEOSchema.getFAQPage(data.faqs) }] : []),
  ]
  return (
    <>
      <TrackView entityType="product" entityId={product.id} entityName={product.name} gaItemId={data.defaultVariant?.sku} />
      <ProductDetailView
        product={product}
        attributeGroups={data.attributeGroups}
        description={product.description ? <PreviewContent content={product.description} fallbackAlt={product.name} className="rich-text" size="base" /> : null}
        related={data.relatedProducts}
        reviews={data.reviews}
        aggregate={data.aggregate}
        faqs={data.faqs}
        services={services}
        shareUrl={shareUrl}
      />
      {jsonLd.map((schema, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLdHtml(schema) }} />)}
    </>
  )
}
