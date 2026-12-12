// Trang chi tiết sản phẩm, giao diện mới (elc-temp#115). Xếp theo mức của IA (design-system/ia/briefs/chi-tiet-san-pham.md): ảnh | mức 1 · mua và nhận máy | dịch vụ · thông số | mô tả · câu hỏi | đánh giá · máy tương tự · chia sẻ.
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
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/shared/components/rex/ui/accordion"
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/shared/components/rex/ui/breadcrumb"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableRow } from "@/shared/components/rex/ui/table"
import { primaryImageUrl } from "@/shared/lib/image-asset"
import { BuyAndReceive } from "./buy-and-receive"
import { BuyBox, ProductDock } from "./buy-box"
import { ModelCode } from "./model-code"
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

function SpecTable({ caption, rows }: { caption: string; rows: Attribute[] }) {
  return (
    <Table>
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableBody>
        {rows.map((av) => (
          <TableRow key={av.id} className="border-0 hover:bg-transparent">
            <TableHead scope="row" className="h-auto w-2/5 px-0 py-1.5 align-top font-normal whitespace-normal text-muted-foreground">{av.name}</TableHead>
            <TableCell className="px-0 py-1.5 text-right align-top whitespace-normal wrap-anywhere">{formatAttributeValue(av)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

// Mức 1: hợp phòng không. Chỉ các thuộc tính trả lời câu đó, có thì hiện.
const FIT_LABELS: Record<string, string> = {
  cong_suat_lam_lanh_btu: "Công suất lạnh",
  pham_vi_lam_lanh: "Phòng phù hợp",
  luu_luong_cap_gio_tuoi: "Lưu lượng gió tươi",
}

// Dữ liệu diện tích đang lặp đơn vị ("Dưới 15 m2 (Từ 30 đến 45 m3)" + "m²"): ô mức 1 chỉ lấy phần diện tích,
// bảng thông số vẫn hiện nguyên giá trị.
function fitValue(av: Attribute): string {
  const text = av.valueText ?? ""
  if (av.code === "pham_vi_lam_lanh" && /m(2|²)/.test(text)) return text.split("(")[0].trim().replace(/m2/g, "m²")
  return formatAttributeValue(av)
}

export function ProductDetailView({ product, attributeGroups, description, related, reviews, aggregate, faqs, services, shareUrl }: ProductDetailViewProps) {
  const category = product.category!
  const all = attributeGroups.flatMap((g) => g.rows)
  const accessories = all.filter((a) => ACCESSORY_CODES.includes(a.code))
  const sku = (product.variants ?? []).find((v) => v.isDefault)?.sku
  const fit = Object.keys(FIT_LABELS).flatMap((code) => all.filter((a) => a.code === code))
  // Ngựa (HP) không suy từ BTU: hãng đặt không đều, lấy đúng thuộc tính đã nhập (xem domain/attribute-format.ts).
  const hpRow = all.find((a) => a.code === "phan_khuc_hp")
  const hp = hpRow && formatAttributeValue(hpRow).replace(/\s*HP$/i, "")
  const highlights = (product.highlights ?? []).filter((h) => h.trim())
  const specs = (
    <div className="flex flex-col gap-6">
      {/* mã thiết bị đã ở khối "Thiết bị đi kèm", không lặp lại trong bảng */}
      {attributeGroups.map((g) => ({ ...g, rows: g.rows.filter((r) => !ACCESSORY_CODES.includes(r.code)) })).filter((g) => g.rows.length > 0).map((g) => (
        <div key={g.label ?? "chung"} className="flex flex-col gap-2">
          {g.label && <MonoLabel as="h3">{g.label}</MonoLabel>}
          <SpecTable caption={`Thông số ${g.label ?? "chung"}`} rows={g.rows} />
        </div>
      ))}
    </div>
  )

  return (
    <main data-surface="product" className="flex min-w-0 flex-col gap-1.5 p-1.5">
      {/* Hàng 1: ảnh và toàn bộ mức 1 trong một ô (máy tính bảng chia ô này làm hai cột). */}
      <div className="grid gap-1.5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col justify-center rounded-xl bg-card p-6">
          <ProductGallery images={product.images ?? []} alt={[product.name, product.brand?.name].filter(Boolean).join(" - ")} />
        </div>

        <div data-column className="flex min-w-0 flex-col gap-6 rounded-xl bg-card p-6">
          <Breadcrumb aria-label="Đường dẫn trang">
            <BreadcrumbList className="text-xs">
              <BreadcrumbItem><BreadcrumbLink href="/san-pham">Sản phẩm</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbSeparator>/</BreadcrumbSeparator>
              <BreadcrumbItem><BreadcrumbLink href={`/san-pham/${category.slug}`}>{category.name}</BreadcrumbLink></BreadcrumbItem>
              <BreadcrumbItem className="sr-only"><BreadcrumbPage>{product.name}</BreadcrumbPage></BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="grid min-w-0 flex-1 gap-6 md:grid-cols-2 lg:flex lg:flex-col">
            <div className="flex min-w-0 flex-col items-start gap-4">
              <div className="flex min-w-0 flex-col gap-1">
                <h1 className="text-2xl leading-snug tracking-tight text-balance lg:text-3xl wrap-break-word">{product.name}</h1>
                {sku && <ModelCode code={sku} />}
              </div>
              {fit.length > 0 && (
                <dl aria-label="Công suất và diện tích phù hợp" className="flex w-full flex-col gap-2 sm:grid sm:grid-cols-2 sm:gap-4">
                  {fit.map((av) => (
                    <div key={av.id} className="flex min-w-0 justify-between gap-4 sm:flex-col sm:justify-start sm:gap-0">
                      <dt className="text-sm text-muted-foreground">{FIT_LABELS[av.code]}</dt>
                      <dd className="min-w-0 text-right text-base wrap-anywhere sm:text-left">
                        {av.code === "cong_suat_lam_lanh_btu" && hp ? <><span className="block">{hp} ngựa (HP)</span><span className="block text-sm">{fitValue(av)}</span></> : fitValue(av)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
              {all.length > 0 && <a href="#thong-so" className="inline-flex min-h-6 items-center gap-1 text-sm transition-colors duration-fast hover:text-muted-foreground">Xem thông số<ArrowDown aria-hidden className="size-4" /></a>}
            </div>
            <div className="flex min-w-0 flex-col"><BuyBox product={product} /></div>
          </div>
        </div>
      </div>

      {/* Hàng 2: mức 2, điều cần biết trước khi nhắn. */}
      <div className="grid gap-1.5 md:grid-cols-2 md:*:only:col-span-2">
        <BuyAndReceive brand={product.brand} />
      {services.length > 0 && (
        <Pane title="Lắp đặt và dịch vụ đi kèm" description="Nhắn Zalo để được khảo sát và báo giá đúng với nơi bạn lắp.">
          <ServiceCards services={services} product={{ name: product.name, slug: product.slug }} />
        </Pane>
      )}
      </div>

      <div id="thong-so" className="grid scroll-mt-20 gap-1.5 lg:grid-cols-2 lg:*:only:col-span-2">
          {all.length > 0 && (
            <Pane title="Thông số đầy đủ">
              {accessories.length > 0 && (
                <div role="group" aria-label="Thiết bị đi kèm" className="flex flex-col gap-2">
                  <MonoLabel as="h3">Thiết bị đi kèm</MonoLabel>
                  <SpecTable caption="Thiết bị đi kèm" rows={accessories} />
                </div>
              )}
              {all.length > LONG_TABLE ? <RevealMore>{specs}</RevealMore> : specs}
            </Pane>
          )}
          {(description || highlights.length > 0) && (
            <Pane title="Mô tả chi tiết">
              {highlights.length > 0 && <ul className="list-disc pl-4 text-sm">{highlights.map((h) => <li key={h}>{h}</li>)}</ul>}
              {description && <RevealMore>{description}</RevealMore>}
            </Pane>
          )}
      </div>

      <div className="grid gap-1.5 lg:grid-cols-2 lg:*:only:col-span-2">
        {faqs.length > 0 && (
          <Pane title="Câu hỏi thường gặp">
            <Accordion>
              {faqs.map((f) => (
                <AccordionItem key={f.id} value={f.id} className="not-last:border-b-0">
                  <AccordionTrigger className="py-3 transition-colors duration-fast hover:text-muted-foreground hover:no-underline">{f.question}</AccordionTrigger>
                  {/* keepMounted: câu trả lời luôn nằm trong HTML cho Google đọc */}
                  <AccordionContent keepMounted className="whitespace-pre-line text-muted-foreground">{f.answer}</AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </Pane>
        )}
          <Pane title="Đánh giá">
            <Reviews productId={product.id} productName={product.name} reviews={reviews} aggregate={aggregate} />
          </Pane>
      </div>

      {related.length > 0 && (
        <Pane title="Sản phẩm tương tự" action={<Link href={`/san-pham/${category.slug}`} className="inline-flex shrink-0 items-center gap-1 text-sm transition-colors duration-fast hover:text-muted-foreground">Xem tất cả<ArrowRight aria-hidden className="size-4" /></Link>}>
          <ProductCards items={related.slice(0, 4).map((p) => ({ id: p.id, slug: p.slug, name: p.name, image: primaryImageUrl(p.images) || null, price: p.displayPrice ? formatPrice(p.displayPrice) : "Liên hệ báo giá" }))} />
        </Pane>
      )}

      <section aria-label="Chia sẻ" className="flex flex-col gap-2 rounded-xl bg-card p-6">
        <MonoLabel as="h2">Chia sẻ</MonoLabel>
        <ShareList url={shareUrl} title={product.name} className="grid gap-x-6 md:grid-cols-2 lg:grid-cols-4" />
      </section>

      <RecentlyViewed productId={product.id} />
      <ProductDock product={product} />
    </main>
  )
}
