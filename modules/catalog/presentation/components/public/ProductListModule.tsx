import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveContentVariablesInDoc } from "@/shared/lib/content-variables";
import { resolveContentVariablesAction } from "@/shared/lib/content-variables-actions";

import { resolveProductDisplayPrice } from "@/modules/catalog/domain/price";
import { BuyNowButton } from "@/shared/components/organisms/layout/user/buy-now-button";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr";

import { ProductGrid } from "@/modules/catalog/presentation/components/ProductGrid";
import { ProductFilterDialogButton } from "@/modules/catalog/presentation/components/public/ProductFilterDialogButton";
import { ProductSearchBox } from "@/modules/catalog/presentation/components/public/ProductSearchBox";
import { trackableSearch } from "@/modules/event/domain/search";
import { TrackSearch } from "@/modules/event/presentation/components/TrackSearch";
import { ProductSortSelect } from "@/modules/catalog/presentation/components/public/ProductSortSelect";
import { ResolvedEntity } from "@/modules/catalog/presentation/resolveProductPath";
import type { SearchEntity } from "@/modules/catalog/presentation/search-entity";
import { boundedProducts, buildCollectionPageSchema, loadProductListData, type SearchParams } from "@/modules/catalog/presentation/product-list-data";
import { FAQAccordion } from "@/modules/faq";
import { Breadcrumbs } from "@/shared/components/organisms/layout/user/breadcrumbs";
import { ProductDescription } from "@/shared/components/organisms/layout/user/product-description";
import { PreviewContent } from "@/shared/components/organisms/layout/user/preview-content";
import { Prose } from "@/shared/components/rex/blocks/prose";
import { RecentlyViewedSection } from "@/shared/components/organisms/layout/user/recently-viewed-section";
import { ScrollToTop } from "@/shared/components/organisms/layout/user/scroll-to-top";
import { ProductListView } from "@/shared/components/rex/product-list/product-list-view";
import { BASE_URL, SEOSchema, toJsonLdHtml } from "@/shared/lib/seo-schema";

interface ProductListModuleProps {
  entity: ResolvedEntity | SearchEntity;
  searchParams?: SearchParams;
  /** "rex" = giao diện mới của trang công khai (elc-temp#115); "old" (mặc định) giữ phần thân cũ. Dữ liệu, JSON-LD và URL như nhau. */
  variant?: "rex" | "old";
}

export async function ProductListModule({
  entity,
  searchParams = {},
  variant = "old",
}: ProductListModuleProps) {
  if (!entity || entity.type === "product") return notFound();

  const pageTitle = entity.data.name;
  const isSearch = entity.type === "search";
  const heroImageUrl = entity.type === "brand" ? entity.data.logoUrl : entity.data.imageUrl;
  // Resolves any contentVariable nodes (product count / price range for
  // this group/category/brand) against the live catalog before render —
  // see content-variables.ts's doc comment for why this can't happen
  // inside PreviewContent itself.
  const heroContent = await resolveContentVariablesInDoc(entity.data.content, resolveContentVariablesAction);
  const warrantyPolicy = entity.type === "brand" ? entity.data.warrantyPolicy : null;

  const {
    products,
    totalCount,
    listFailed,
    facets,
    quickNavGroups,
    faqs,
    showBrandFacet,
    currentBrandIds,
    currentMinPrice,
    currentMaxPrice,
    currentAttrTokens,
    currentAttrRanges,
    breadcrumbParent,
    currentYear,
    priceValidUntil,
  } = await loadProductListData(entity, searchParams);
  const searchedFor = trackableSearch(searchParams);

  // See PREVIEW_LIMIT's own comment — only group/brand pages get bounded,
  // and only when they actually exceed it (most brands/all categories
  // never do). `products` (full, unbounded) stays the source for facets/
  // childCategories/totalCount above; `displayProducts` is what actually
  // renders as cards and goes into this page's own JSON-LD.
  const displayProducts = boundedProducts(entity.type, products);

  // Hide the facet the page itself is already locked to — same reasoning
  // as showBrandFacet=false for brand pages, just for one attribute code
  // instead of the whole brand block.
  const visibleAttributeFacets =
    entity.type === "hp_page"
      ? facets.attributes.filter((a) => a.code !== entity.data.attributeCode)
      : facets.attributes;

  // Trang kết quả tìm kiếm là noindex: không dựng CollectionPage. BreadcrumbList do phần đường dẫn của từng bản tự phát.
  const jsonLd = isSearch ? null : (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: toJsonLdHtml(
            buildCollectionPageSchema({ pageTitle, pageUrl: `${BASE_URL}/san-pham/${entity.data.slug}`, displayProducts, totalCount, priceValidUntil }),
          ),
        }}
      />
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: toJsonLdHtml({ "@context": "https://schema.org", ...SEOSchema.getFAQPage(faqs) }),
          }}
        />
      )}
    </>
  );
  // A failed load also counts 0; that is not what the term found.
  const track = searchedFor && !listFailed ? <TrackSearch term={searchedFor} results={totalCount} /> : null;

  if (variant === "rex") {
    return (
      <ProductListView
        crumbs={[
          { label: "Sản phẩm", href: "/san-pham" },
          ...(breadcrumbParent ? [breadcrumbParent] : []),
          { label: pageTitle },
        ]}
        title={pageTitle}
        image={heroImageUrl ? { src: heroImageUrl, alt: pageTitle } : null}
        warranty={warrantyPolicy}
        quickNavGroups={quickNavGroups}
        controls={
          <>
            <ProductSearchBox />
            <ProductFilterDialogButton
              brands={facets.brands}
              showBrandFacet={showBrandFacet}
              currentBrandIds={currentBrandIds}
              price={facets.price}
              currentMinPrice={currentMinPrice}
              currentMaxPrice={currentMaxPrice}
              attributes={visibleAttributeFacets}
              currentAttrTokens={currentAttrTokens}
              currentAttrRanges={currentAttrRanges}
            />
            <ProductSortSelect />
          </>
        }
        products={displayProducts}
        renderAction={(p) => (
          <BuyNowButton productId={p.id} productName={p.name} productSlug={p.slug} salePrice={resolveProductDisplayPrice(p)} className="w-full" />
        )}
        totalCount={totalCount}
        emptyText={
          entity.type === "search"
            ? `Không có sản phẩm khớp “${entity.data.term}”. Thử mã model hoặc từ ngắn hơn.`
            : "Không tìm thấy sản phẩm nào."
        }
        description={heroContent ? <Prose content={heroContent} fallbackAlt={pageTitle} /> : null}
        faqs={faqs}
        extra={
          <>
            {track}
            {jsonLd}
          </>
        }
      />
    );
  }

  return (
    <main className="w-full bg-background min-h-screen public-catalog-page">
      {track}
      <div className="w-full flex flex-col gap-6 p-4 md:p-6 lg:p-8 max-w-350 mx-auto">
        <Breadcrumbs
          items={[
            { label: "Sản phẩm", href: "/san-pham" },
            ...(breadcrumbParent ? [breadcrumbParent] : []),
            { label: pageTitle, href: isSearch ? "/san-pham" : `/san-pham/${entity.data.slug}`, active: true },
          ]}
        />

        <div className="flex flex-col gap-4 pb-6 border-b border-dashed border-border/40">
          <div className="flex items-center gap-4">
            {heroImageUrl && (
              <div className="shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-white border border-border/50">
                <Image
                  src={heroImageUrl}
                  alt={pageTitle}
                  width={64}
                  height={64}
                  className="w-full h-full object-contain"
                />
              </div>
            )}
            <h1 className="type-headline">{pageTitle}</h1>
          </div>

          {warrantyPolicy && (
            <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card px-4 py-3 type-body-sm">
              <ShieldCheck className="shrink-0 translate-y-0.5" />
              <div className="flex flex-col gap-0.5">
                <span className="type-label">Chính sách bảo hành</span>
                <span className="text-muted-foreground text-balance">{warrantyPolicy}</span>
              </div>
            </div>
          )}

          {quickNavGroups.length > 0 && (
            <nav aria-label="Xem nhanh theo phân khúc" className="flex flex-col gap-3">
              {quickNavGroups.map((group, groupIndex) => (
                <div key={group.label} className="flex flex-col gap-1.5">
                  {/* A label for the list below, not a heading: the nav is
                      already a labelled landmark, and an h3 here jumped from
                      the page h1 straight to h3. */}
                  <p id={`quick-nav-${groupIndex}`} className="type-caption text-muted-foreground">{group.label}</p>
                  {/* Horizontal scroll instead of wrap — a group like "Phân
                      khúc công suất (HP)" has 12 items, and wrapping them
                      pushed the whole page taller on mobile before a user
                      even reaches the product grid. Plain native overflow
                      instead of Radix's ScrollArea — that component's scroll
                      handling turned out to depend on its own <ScrollBar>
                      being mounted (removing it broke drag-scroll entirely,
                      found 2026-09-27), where a bare `overflow-x-auto` div
                      always scrolls via native touch/wheel/drag regardless
                      of whether the bar itself is visible; the 3 classes
                      below just hide that native bar cross-browser. */}
                  <div className="w-full overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <ul aria-labelledby={`quick-nav-${groupIndex}`} className="flex w-max gap-2 pb-1">
                      {group.items.map((item) => (
                        <li key={item.id} className="shrink-0">
                          <Link
                            href={`/san-pham/${item.slug}`}
                            aria-label={item.name}
                            className="block rounded-md border border-border px-2.5 py-1.5 type-body-sm hover:bg-muted/50 transition-colors"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </nav>
          )}
        </div>

        <RecentlyViewedSection />

        <section aria-label="Danh sách sản phẩm" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex-1 min-w-0">
            <ProductSearchBox />
          </div>

          <div className="order-2 sm:order-4">
            <ProductFilterDialogButton
              brands={facets.brands}
              showBrandFacet={showBrandFacet}
              currentBrandIds={currentBrandIds}
              price={facets.price}
              currentMinPrice={currentMinPrice}
              currentMaxPrice={currentMaxPrice}
              attributes={visibleAttributeFacets}
              currentAttrTokens={currentAttrTokens}
              currentAttrRanges={currentAttrRanges}
            />
          </div>

          {/* forces Sort onto its own line on mobile only */}
          <div className="basis-full order-3 sm:hidden" />

          <div className="order-6 sm:order-5">
            <ProductSortSelect />
          </div>
        </div>

        {displayProducts.length > 0 ? (
          <ProductGrid products={displayProducts} headingAs="h2" />
        ) : (
          <div className="py-24 text-center min-h-75 w-full">
            <p className="text-muted-foreground/60 italic type-body-sm">
              {entity.type === "search"
                ? `Không có sản phẩm khớp “${entity.data.term}”. Thử mã model hoặc từ ngắn hơn.`
                : "Không tìm thấy sản phẩm nào."}
            </p>
          </div>
        )}
        </section>

        {/* Đặt sau lưới sản phẩm, không phải trước — người xem trang danh
            mục cần thấy sản phẩm trước tiên; nội dung mô tả chỉ dành cho ai
            muốn tìm hiểu thêm, nên không nên chắn đường mua trước lưới. */}
        {heroContent ? (
          <ProductDescription variant="hero">
            <PreviewContent content={heroContent} fallbackAlt={pageTitle} size="sm" className="typeset-hero" />
          </ProductDescription>
        ) : null}

        {faqs.length > 0 && (
          <section className="border-t border-dashed border-border/40 pt-6">
            <FAQAccordion faqs={faqs} />
          </section>
        )}
      </div>

      <div className="w-full max-w-350 mx-auto px-4 md:px-6 lg:px-8 py-6 border-t border-dashed border-border/40">
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 text-muted-foreground">
          <small className="type-caption">&copy; {currentYear} Điện máy ELC.</small>
          <ScrollToTop className="flex items-center gap-2 cursor-pointer hover:text-foreground transition-colors">
            <small className="type-caption">Quay lại đầu trang</small>
          </ScrollToTop>
        </div>
      </div>

      {jsonLd}
    </main>
  );
}
