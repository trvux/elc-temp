// Trang chi tiết sản phẩm, giao diện mới (elc-temp#115). Bố cục đã duyệt: ảnh · (thông tin + giá) · (chia sẻ + ô chừa trống), rồi thông số dưới ảnh và mô tả dưới hai cột còn lại.
// Khối không có dữ liệu thì không vẽ. Mọi chữ (thông số, mô tả, câu hỏi) nằm trong HTML kể cả khi đang gập.
import { ArrowDown, ArrowRight } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { formatAttributeValue, formatPrice, type ProductWithRelations } from "@/modules/catalog/domain"
import type { FAQ } from "@/modules/faq/domain/types"
import type { Review, ReviewAggregate } from "@/modules/review/domain"
import type { Service } from "@/modules/service/domain/types"
import { MonoLabel } from "@/shared/components/rex/patterns/mono-label"
import { Pane } from "@/shared/components/rex/patterns/pane"
import { ProductGallery } from "@/shared/components/rex/patterns/product-gallery"
import { RevealMore } from "@/shared/components/rex/patterns/reveal-more"
import { ShareList } from "@/shared/components/rex/patterns/share-list"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/shared/components/rex/ui/breadcrumb"
import { primaryImageUrl } from "@/shared/lib/image-asset"
import { BuyBox, ProductDock } from "./buy-box"
import { ProductCards } from "./product-cards"
import { RecentlyViewed } from "./recently-viewed"
import { Reviews } from "./reviews"
import { ServiceCards } from "./service-cards"

type Attribute = NonNullable<ProductWithRelations["attributeValues"]>[number]

export interface ProductDetailViewProps {
  product: ProductWithRelations
  attributeGroups: { label: string | null; rows: Attribute[] }[]
  description: ReactNode
  related: ProductWithRelations[]
  reviews: Review[]
  aggregate: ReviewAggregate
  faqs: FAQ[]
  services: Service[]
  shareUrl: string
}

const ACCESSORY_CODES = ["ma_dan_lanh", "ma_dan_nong", "ma_mat_na"]
const LONG_TABLE = 8

function SpecRows({ rows }: { rows: Attribute[] }) {
  return (
    <dl>
      {rows.map((av) => (
        <div key={av.id} className="grid grid-cols-5 gap-3 py-1.5 text-sm">
          <dt className="col-span-2 min-w-0 text-muted-foreground">{av.name}</dt>
          <dd className="col-span-3 min-w-0 text-right wrap-anywhere">{formatAttributeValue(av)}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ProductDetailView({ product, attributeGroups, description, related, reviews, aggregate, faqs, services, shareUrl }: ProductDetailViewProps) {
  const category = product.category!
  const all = attributeGroups.flatMap((g) => g.rows)
  const accessories = all.filter((a) => ACCESSORY_CODES.includes(a.code))
  const sku = (product.variants ?? []).find((v) => v.isDefault)?.sku
  const highlights = (product.highlights ?? []).filter((h) => h.trim())
  const specs = (
    <div className="flex flex-col gap-6">
      {/* mã thiết bị đã ở khối "Thiết bị đi kèm", không lặp lại trong bảng */}
      {attributeGroups.map((g) => ({ ...g, rows: g.rows.filter((r) => !ACCESSORY_CODES.includes(r.code)) })).filter((g) => g.rows.length > 0).map((g) => (
        <div key={g.label ?? "chung"} className="flex flex-col gap-2">
          {g.label && <MonoLabel as="h3">{g.label}</MonoLabel>}
          <SpecRows rows={g.rows} />
        </div>
      ))}
    </div>
  )

  return (
    <main data-surface="product" className="flex min-w-0 flex-col gap-1.5 p-1.5">
      <div className="grid gap-1.5 md:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0 rounded-xl bg-card p-6 md:col-span-2">
          <ProductGallery images={product.images ?? []} alt={[product.name, product.brand?.name].filter(Boolean).join(" - ")} />
        </div>

        <div data-column className="grid min-w-0 gap-1.5 lg:grid-rows-2">
          <div className="flex min-w-0 flex-col gap-4 rounded-xl bg-card p-6">
          <Breadcrumb aria-label="Đường dẫn trang">
            <BreadcrumbList>
              <BreadcrumbItem><BreadcrumbLink href="/san-pham">Sản phẩm</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator>/</BreadcrumbSeparator>
              <BreadcrumbItem><BreadcrumbLink href={`/san-pham/${category.slug}`}>{category.name}</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbItem className="sr-only"><BreadcrumbPage>{product.name}</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          {/* Ô kiểu Rex: tên, dòng xám cùng cỡ, hành động ở đáy ô. */}
          <div className="mt-auto flex flex-col gap-2 pt-10">
            <h1 className="text-2xl leading-snug tracking-tight text-balance wrap-break-word">{product.name}</h1>
            <p className="text-2xl leading-snug tracking-tight text-muted-foreground">{[product.brand?.name, category.name].filter(Boolean).join(" · ")}</p>
            {sku && <p className="font-mono text-sm wrap-anywhere text-muted-foreground">{sku}</p>}
          </div>
          {all.length > 0 && <a href="#thong-so" className="inline-flex min-h-6 items-center gap-1 self-start text-base hover:text-muted-foreground">Xem thông số<ArrowDown aria-hidden className="size-4" /></a>}
        </div>
          <div className="flex min-w-0 flex-col rounded-xl bg-card p-6"><BuyBox product={product} /></div>
        </div>

        <div className="grid min-w-0 gap-1.5 lg:grid-rows-2">
          <section aria-label="Chia sẻ" className="flex flex-col gap-2 rounded-xl bg-card p-6">
            <MonoLabel as="h2">Chia sẻ</MonoLabel>
            <ShareList url={shareUrl} title={product.name} />
          </section>
          {/* Chủ dự án giữ chỗ, chưa quyết nội dung (12/12). */}
          <div data-empty-pane aria-hidden className="hidden rounded-xl bg-card lg:block" />
        </div>
      </div>

      {(all.length > 0 || description) && (
        <div id="thong-so" className="grid scroll-mt-20 gap-1.5 lg:grid-cols-4">
          {all.length > 0 && (
            <Pane title="Thông số đầy đủ" className="lg:col-span-2">
              {accessories.length > 0 && (
                <div role="group" aria-label="Thiết bị đi kèm" className="flex flex-col gap-2">
                  <MonoLabel as="h3">Thiết bị đi kèm</MonoLabel>
                  <SpecRows rows={accessories} />
                </div>
              )}
              {all.length > LONG_TABLE ? <RevealMore>{specs}</RevealMore> : specs}
            </Pane>
          )}
          {(description || highlights.length > 0) && (
            <Pane title="Mô tả chi tiết" className="lg:col-span-2">
              {highlights.length > 0 && <ul className="list-disc pl-4 text-sm">{highlights.map((h) => <li key={h}>{h}</li>)}</ul>}
              {description && <RevealMore>{description}</RevealMore>}
            </Pane>
          )}
        </div>
      )}

      {services.length > 0 && (
        <Pane title="Lắp đặt và dịch vụ đi kèm" description="Nhắn Zalo để được khảo sát và báo giá đúng với nơi bạn lắp.">
          <ServiceCards services={services} product={{ name: product.name, slug: product.slug }} />
        </Pane>
      )}

      <div className="grid gap-1.5 lg:grid-cols-2 lg:*:only:col-span-2">
      {faqs.length > 0 && (
        <Pane title="Câu hỏi thường gặp">
          <div>
            {faqs.map((f) => (
              <details key={f.id} className="py-3 text-sm">
                <summary className="min-h-6 cursor-pointer">{f.question}</summary>
                <p className="pt-2 whitespace-pre-line text-muted-foreground">{f.answer}</p>
              </details>
            ))}
          </div>
        </Pane>
      )}

      <Pane title="Đánh giá">
        <Reviews productId={product.id} productName={product.name} reviews={reviews} aggregate={aggregate} />
      </Pane>
      </div>

      {related.length > 0 && (
        <Pane title="Sản phẩm tương tự" action={<Link href={`/san-pham/${category.slug}`} className="inline-flex shrink-0 items-center gap-1 text-sm hover:text-muted-foreground">Xem tất cả<ArrowRight aria-hidden className="size-4" /></Link>}>
          <ProductCards items={related.slice(0, 4).map((p) => ({ id: p.id, slug: p.slug, name: p.name, image: primaryImageUrl(p.images) || null, price: p.displayPrice ? formatPrice(p.displayPrice) : "Liên hệ báo giá" }))} />
        </Pane>
      )}

      <RecentlyViewed productId={product.id} />
      <ProductDock product={product} />
    </main>
  )
}
