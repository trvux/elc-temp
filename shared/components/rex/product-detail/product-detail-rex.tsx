import { notFound } from "next/navigation";
import { resolveDefaultVariant, resolveProductDisplayPrice, type ProductWithRelations } from "@/modules/catalog/domain";
import { ProductGrid } from "@/modules/catalog/presentation/components/ProductGrid";
import { getRelatedProducts } from "@/modules/catalog/presentation/getRelatedProducts";
import { getCategoryByIdAction } from "@/modules/category/presentation/actions";
import { getContactsAction } from "@/modules/contact/presentation/actions";
import { TrackView } from "@/modules/event";
import { FAQAccordion, getFAQsAction } from "@/modules/faq";
import { getProductLineByIdAction } from "@/modules/product-line/presentation/actions";
import { getReviewsAction } from "@/modules/review";
import { ReviewSection } from "@/modules/review/presentation/components/ReviewSection";
import { ProductServicesSection } from "@/modules/service/presentation/components/public/ProductServicesSection";
import { TrackProductView } from "@/shared/components/organisms/layout/user/track-product-view";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { primaryImageUrl } from "@/shared/lib/image-asset";
import { toJsonLdHtml, SEOSchema } from "@/shared/lib/seo-schema";

import { buildProductJsonLd, rollingPriceValidUntil } from "./json-ld";
import { ProductDetailView } from "./product-detail-view";

/**
 * Chi tiết sản phẩm, giao diện mới. Lấy cùng dữ liệu và phát cùng JSON-LD, sự kiện GA4 như bản cũ;
 * chỉ phần trình bày đổi (ProductDetailView).
 */
export async function ProductDetailRex({ product }: { product: ProductWithRelations }) {
  const { data: rawContacts } = await getContactsAction();
  const contacts = (rawContacts || []).filter((c) => c.isActive);
  const [related, { data: reviews, aggregate }, { data: productLine }, { data: categoryWithGroup }, { data: faqs }] = await Promise.all([
    getRelatedProducts(product),
    getReviewsAction("product", product.id),
    product.productLineId ? getProductLineByIdAction(product.productLineId) : Promise.resolve({ data: null }),
    product.category?.id ? getCategoryByIdAction(product.category.id) : Promise.resolve({ data: null }),
    getFAQsAction("product", product.id),
  ]);
  const category = product.category;
  if (!category) notFound();

  const finalPrice = resolveProductDisplayPrice(product);
  const defaultVariant = resolveDefaultVariant(product);
  const modelCode = defaultVariant?.mpn || defaultVariant?.sku?.split("/")[0]?.trim() || null;

  const jsonLd = buildProductJsonLd({
    product,
    categoryName: category.name,
    groupName: categoryWithGroup?.group?.name,
    productLineName: productLine?.name,
    finalPrice,
    defaultVariant,
    priceValidUntil: rollingPriceValidUntil(),
    related,
    reviews,
    aggregate,
  });

  return (
    <>
      <TrackProductView productId={product.id} />
      <TrackView entityType="product" entityId={product.id} entityName={product.name} gaItemId={defaultVariant?.sku} />
      <ProductDetailView
        product={product}
        category={category}
        modelCode={modelCode}
        contacts={contacts}
        finalPrice={finalPrice || null}
        defaultVariant={defaultVariant}
        currentYear={new Date().getFullYear()}
        services={<ProductServicesSection productName={product.name} productSlug={product.slug} categoryId={category.id} />}
        reviews={
          <Pane title="Đánh giá sản phẩm">
            <ReviewSection
              entityType="product"
              entityId={product.id}
              entityName={product.name}
              entityImage={primaryImageUrl(product.images ?? [])}
              reviews={reviews}
              aggregate={aggregate}
            />
          </Pane>
        }
        faqs={
          faqs.length > 0 ? (
            <Pane title="Câu hỏi thường gặp">
              <FAQAccordion faqs={faqs} />
            </Pane>
          ) : null
        }
        related={
          related.length > 0 ? (
            <Pane title="Sản phẩm liên quan">
              <ProductGrid products={related} headingAs="h3" />
            </Pane>
          ) : null
        }
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: toJsonLdHtml(jsonLd) }} />
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", ...SEOSchema.getFAQPage(faqs) }) }}
        />
      )}
    </>
  );
}
