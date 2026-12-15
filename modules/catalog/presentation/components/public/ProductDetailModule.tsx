import { ProductWithRelations, formatAttributeValue } from "@/modules/catalog/domain";
import { ProductGrid } from "@/modules/catalog/presentation/components/ProductGrid";
import { ProductImageGallery } from "@/modules/catalog/presentation/components/public/ProductImageGallery";
import { ProductVariantSwitcher } from "@/modules/catalog/presentation/components/public/ProductVariantSwitcher";
import { TrackView } from "@/modules/event";
import { ReviewSection } from "@/modules/review/presentation/components/ReviewSection";
import { Breadcrumbs } from "@/shared/components/organisms/layout/user/breadcrumbs";
import { ExpandableContent } from "@/shared/components/organisms/layout/user/expandable-content";
import { ProductDescription } from "@/shared/components/organisms/layout/user/product-description";
import { PreviewContent } from "@/shared/components/organisms/layout/user/preview-content";
import { ProductFloatingBar } from "@/shared/components/organisms/layout/user/product-floating-bar";
import { RecentlyViewedSection } from "@/shared/components/organisms/layout/user/recently-viewed-section";
import { ScrollToTop } from "@/shared/components/organisms/layout/user/scroll-to-top";
import { TrackProductView } from "@/shared/components/organisms/layout/user/track-product-view";
import { InView } from "@/shared/components/molecules/motion-primitives/in-view";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { primaryImageUrl } from "@/shared/lib/image-asset";
import { BASE_URL, SEOSchema, toJsonLdHtml } from "@/shared/lib/seo-schema";
import { FAQAccordion } from "@/modules/faq";
import { ProductServicesSection } from "@/modules/service/presentation/components/public/ProductServicesSection";
import { cn } from "@/shared/lib/utils";
import { notFound } from "next/navigation";
import { buildProductSchema, loadProductDetail, MERCHANT_RETURN_POLICY, MERCHANT_SHIPPING_DETAILS } from "@/modules/catalog/presentation/product-detail-data";

export { MERCHANT_RETURN_POLICY, MERCHANT_SHIPPING_DETAILS };

export async function ProductDetailModule({
  product,
}: {
  product: ProductWithRelations;
}) {
  const data = await loadProductDetail(product);
  const { contacts, currentYear, relatedProducts, reviews, aggregate, faqs, attributeGroups, finalPrice, defaultVariant, images } = data;

  const category = product.category;
  if (!category) notFound();

  const totalSpecRows = attributeGroups.reduce((sum, g) => sum + g.rows.length, 0);
  // Only collapse when the table is actually long enough to need it — a
  // 3-row spec list doesn't need a "Xem thêm" button under it.
  const SPEC_COLLAPSE_THRESHOLD = 8;
  const highlights = (product.highlights || []).filter((h) => h.trim());
  const hasHighlights = highlights.length > 0;
  const hasSpecs = attributeGroups.length > 0;
  // displayPrice (default-variant cache, see elc-go/docs/product-v2-design.md)
  // is the source of truth once a product has real variants — used here for
  // the floating CTA bar / recently-viewed snapshot, which (unlike
  // ProductVariantSwitcher below) don't track the customer's live selection.

  const breadcrumbItems = [
    { label: "Sản phẩm", href: "/san-pham" },
    { label: category.name, href: `/san-pham/${category.slug}` },
    { label: product.name, href: `/san-pham/${product.slug}`, active: true },
  ];

  return (
    <main className="w-full bg-background min-h-screen flex flex-col">
      <TrackProductView productId={product.id} />
      <TrackView
        entityType="product"
        entityId={product.id}
        entityName={product.name}
        gaItemId={defaultVariant?.sku}
      />

      <div className="w-full max-w-350 mx-auto px-4 md:px-6 lg:px-8 pt-4">
        <Breadcrumbs items={breadcrumbItems} />
      </div>

      {/* ===== HERO: ẢNH + THÔNG TIN SẢN PHẨM ===== */}
      <section className="w-full max-w-350 mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-10">
        <InView
          viewOptions={{ once: true }}
          variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}
          transition={{ duration: 0.5, ease: "easeOut" }}
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
            <ProductImageGallery
              images={images}
              fallbackAlt={`${product.name} ${defaultVariant?.sku ? `(${defaultVariant.sku})` : ""} - ${product.brand?.name || "ELC"} - Điện máy ELC`}
              shareUrl={`${BASE_URL}/san-pham/${product.slug}`}
              shareTitle={product.name}
            />

            <div className="flex flex-col gap-4">
              <h1
                className={cn(
                  "type-headline w-full wrap-break-word",
                  product.nameAlign === "center" && "text-center",
                  product.nameAlign === "right" && "text-right",
                )}
              >
                {product.name}
              </h1>

              <ProductVariantSwitcher
                product={product}
                variants={product.variants || []}
                options={product.options || []}
                contacts={contacts || []}
              />
            </div>
          </div>
        </InView>
      </section>

      {/* ===== THÔNG SỐ KỸ THUẬT / MÔ TẢ SẢN PHẨM =====
          Stacked sections, not tabs — both are always present in the
          server-rendered DOM. A tabbed layout only mounts the active
          panel's content client-side, so Googlebot (which renders JS but
          never clicks) only ever saw whichever panel was the default —
          the other one was invisible to indexing. */}
      {(hasHighlights || hasSpecs || product.description) && (
        <section className="w-full max-w-350 mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-10 border-t border-dashed border-border/40">
          {/* Floating CTA bar trigger — sits at the top of this section instead
              of right after the hero CTA, so on mobile (where the hero alone
              can exceed one viewport) the bar only appears once the user
              actually scrolls down to the specs/description, not on
              first paint before they've seen the hero at all. */}
          <div id="product-cta-sentinel" aria-hidden="true" />

          <div className="flex flex-col gap-12 md:gap-16">
            {hasHighlights && (
              <section aria-labelledby="product-highlights-heading">
                <h2 id="product-highlights-heading" className="type-title text-center mb-8">
                  Đặc điểm nổi bật
                </h2>
                <ul className="max-w-3xl mx-auto flex flex-col gap-3">
                  {highlights.map((item, i) => (
                    <li key={i} className="flex items-start gap-3">
                      <CheckCircle aria-hidden="true" weight="fill" className="mt-0.5 size-5 shrink-0 text-primary" />
                      <span className="type-body-sm md:type-body">{item}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {hasSpecs && (
              <section
                aria-labelledby="product-specs-heading"
                className={cn(hasHighlights && "pt-12 md:pt-16 border-t border-dashed border-border/40")}
              >
                <h2 id="product-specs-heading" className="type-title text-center mb-8">
                  Thông số kỹ thuật
                </h2>
                {(() => {
                  const specList = (
                    <div className="max-w-3xl mx-auto flex flex-col gap-6">
                      {attributeGroups.map((group) => (
                        <div key={group.label ?? "__chung__"} className="flex flex-col gap-2">
                          {group.label && (
                            <h3 className="type-body-strong">{group.label}</h3>
                          )}
                          {/* name/value pairs are a description list, not a list of items */}
                          <dl className="flex w-full flex-col rounded-xl border border-border/50 overflow-hidden bg-white/50">
                            {group.rows.map((av) => (
                              <div
                                key={av.id}
                                className="flex flex-wrap items-center gap-2.5 px-3 py-3 border-t border-border/50 first:border-t-0"
                              >
                                <dt className="flex-1 type-body-sm text-muted-foreground">{av.name}</dt>
                                <dd className="type-caption">{formatAttributeValue(av)}</dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      ))}
                    </div>
                  );

                  return totalSpecRows > SPEC_COLLAPSE_THRESHOLD ? (
                    <ExpandableContent>{specList}</ExpandableContent>
                  ) : (
                    specList
                  );
                })()}
              </section>
            )}

            {product.description && (
              <section
                aria-labelledby="product-description-heading"
                className={cn(
                  (hasHighlights || hasSpecs) && "pt-12 md:pt-16 border-t border-dashed border-border/40",
                )}
              >
                <h2 id="product-description-heading" className="type-title text-center mb-8">
                  Mô tả sản phẩm
                </h2>
                {/* max-w-2xl, not max-w-4xl — was even wider than the
                    other 4 pages rendering PreviewContent (all max-w-3xl,
                    now also max-w-2xl), an inconsistency on top of the
                    readability issue. See tin-tuc/[slug]/page.tsx's
                    identical comment: measured against Linear's ~624px
                    blog column, 2xl (672px) is the closest Tailwind step. */}
                <div className="max-w-2xl mx-auto">
                  <ProductDescription>
                    <PreviewContent content={product.description} fallbackAlt={product.name} size="lg" />
                  </ProductDescription>
                </div>
              </section>
            )}
          </div>
        </section>
      )}

      {/* ===== LẮP ĐẶT VÀ DỊCH VỤ ĐI KÈM ===== */}
      <ProductServicesSection productName={product.name} productSlug={product.slug} categoryId={category.id} />

      {/* ===== SẢN PHẨM ĐÃ XEM =====
          No border-t here (unlike the sections around it) — RecentlyViewedSection
          renders null client-side when there's no history, and this section's
          presence can't be checked server-side, so a static divider would be
          left dangling above the review section on a first-time visit. */}
      <section className="w-full max-w-350 mx-auto px-4 md:px-6 lg:px-8 pt-6 md:pt-10">
        <RecentlyViewedSection />
      </section>

      {/* ===== ĐÁNH GIÁ SẢN PHẨM ===== */}
      <section className="w-full max-w-350 mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-10 border-t border-dashed border-border/40">
        <ReviewSection
          entityType="product"
          entityId={product.id}
          entityName={product.name}
          entityImage={primaryImageUrl(images)}
          reviews={reviews}
          aggregate={aggregate}
        />
      </section>

      {/* ===== CÂU HỎI THƯỜNG GẶP ===== */}
      {faqs.length > 0 && (
        <section className="w-full max-w-350 mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-10 border-t border-dashed border-border/40">
          <FAQAccordion faqs={faqs} />
        </section>
      )}

      {/* ===== SẢN PHẨM LIÊN QUAN ===== */}
      {relatedProducts.length > 0 && (
        <section className="w-full max-w-350 mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-10 border-t border-dashed border-border/40">
          <div role="region" aria-labelledby="related-products-heading" className="w-full flex flex-col gap-6">
            <h2 id="related-products-heading" className="type-title">
              Sản phẩm liên quan
            </h2>
            <ProductGrid products={relatedProducts} headingAs="h3" />
          </div>
        </section>
      )}

      {/* ===== FOOTER BẢN QUYỀN ===== */}
      <section className="w-full max-w-350 mx-auto px-4 md:px-6 lg:px-8 py-6 border-t border-dashed border-border/40">
        <footer className={cn("w-full flex flex-col md:flex-row justify-between items-center gap-6 text-muted-foreground")}>
          <small className="type-caption">&copy; {currentYear} Điện máy ELC.</small>
          <ScrollToTop className="flex items-center gap-2 cursor-pointer hover:text-foreground transition-colors">
            <small className="type-caption">Quay lại đầu trang</small>
          </ScrollToTop>
        </footer>
      </section>

      {/* ===== MOBILE FLOATING BAR ===== */}
      <ProductFloatingBar
        productId={product.id}
        productName={product.name}
        salePrice={finalPrice || 0}
        originalPrice={defaultVariant?.originalPrice || 0}
        discountPercent={defaultVariant?.discountPercent || 0}
        productImage={primaryImageUrl(images) || null}
        productSlug={product.slug}
        contacts={contacts}
      />

      {/* ===== JSON-LD ===== (BreadcrumbList do <Breadcrumbs> phát) */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLdHtml(buildProductSchema(product, data)) }} />
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", ...SEOSchema.getFAQPage(faqs) }) }}
        />
      )}
    </main>
  );
}
