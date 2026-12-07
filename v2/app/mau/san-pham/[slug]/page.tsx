import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ProductDetail } from "@/components/features/product-detail"
import { bySlug, products } from "@/lib/fixtures/san-pham"
import { jsonLd } from "@/lib/json-ld"

export const dynamicParams = false
export function generateStaticParams() { return products.map((p) => ({ slug: p.slug })) }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = bySlug((await params).slug)
  return { title: p ? p.name : "Sản phẩm", robots: { index: false, follow: false } }
}

export default async function SanPham({ params }: { params: Promise<{ slug: string }> }) {
  const p = bySlug((await params).slug)
  if (!p) notFound()
  const ld = { "@context": "https://schema.org", "@type": "Product", name: p.name, brand: { "@type": "Brand", name: p.brand }, ...(p.model ? { mpn: p.model } : {}), ...(p.price ? { offers: { "@type": "Offer", priceCurrency: "VND", price: p.price } } : {}) }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <ProductDetail product={p} />
    </>
  )
}
