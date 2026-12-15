import { formatAttributeValue, type ProductVariant, type ProductWithRelations } from "@/modules/catalog/domain";
import { MERCHANT_RETURN_POLICY, MERCHANT_SHIPPING_DETAILS } from "@/modules/catalog/presentation/components/public/ProductDetailModule";
import type { Review, ReviewAggregate } from "@/modules/review/domain/types";
import { AVAILABILITY_SCHEMA, BASE_URL, BRAND_SAME_AS } from "@/shared/lib/seo-schema";

// Bản trình bày mới giữ nguyên JSON-LD của trang cũ (SEO không đổi). Logic lấy từ ProductDetailModule;
// khi bỏ giao diện cũ thì file này là nguồn duy nhất. Lý do từng trường: xem chú thích ở ProductDetailModule.
const CONDITION_SCHEMA: Record<string, string> = {
  "Mới": "https://schema.org/NewCondition",
  "Cũ": "https://schema.org/UsedCondition",
};
const ADDITIONAL_TYPE_BY_CATEGORY: Record<string, string> = {
  "Bảng điều khiển": "https://www.wikidata.org/wiki/Q107894145",
  "Công tắc thông minh": "https://www.wikidata.org/wiki/Q962420",
  "Cảm biến thông minh": "https://www.wikidata.org/wiki/Q167676",
  "Remote cầm tay": "https://www.wikidata.org/wiki/Q185091",
};
const ADDITIONAL_TYPE_BY_GROUP: Record<string, string> = {
  "Máy lạnh": "https://www.wikidata.org/wiki/Q1265533",
  "Cấp khí tươi thu hồi nhiệt": "https://www.wikidata.org/wiki/Q1601523",
  "Máy lọc nước": "https://www.wikidata.org/wiki/Q116798568",
};

const indoorSku = (sku: string) => sku.split("/")[0]?.trim() || undefined;

// Không có ngày hết khuyến mãi thật trong dữ liệu: dùng cửa sổ trượt 30 ngày như trang cũ (tách hàm để không gọi Date.now trong lúc render).
export function rollingPriceValidUntil(): string {
  return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

type RelatedStub = { slug: string; name: string };

export function buildProductJsonLd({
  product, categoryName, groupName, productLineName, finalPrice, defaultVariant, priceValidUntil, related, reviews, aggregate,
}: {
  product: ProductWithRelations;
  categoryName: string;
  groupName?: string;
  productLineName?: string;
  finalPrice: number;
  defaultVariant: ProductVariant | undefined;
  priceValidUntil: string;
  related: RelatedStub[];
  reviews: Review[];
  aggregate: ReviewAggregate;
}) {
  const pageUrl = `${BASE_URL}/san-pham/${product.slug}`;
  const images = product.images ?? [];
  const allAv = (product.attributeValues ?? []).filter(
    (av) => av.valueText || av.valueNumber != null || av.valueBoolean != null || (av.valueOptions && av.valueOptions.length > 0),
  );
  const additionalProperty = allAv.map((av) => ({
    "@type": "PropertyValue",
    name: av.name,
    value: formatAttributeValue(av),
    ...(av.unit ? { unitText: av.unit } : {}),
  }));
  const indoorW = allAv.find((av) => av.code === "trong_luong_dan_lanh")?.valueNumber;
  const outdoorW = allAv.find((av) => av.code === "trong_luong_dan_nong")?.valueNumber;
  const singleW = allAv.find((av) => av.code === "trong_luong")?.valueNumber;
  const totalWeightKg = indoorW != null && outdoorW != null ? indoorW + outdoorW : (indoorW ?? outdoorW ?? singleW ?? undefined);
  const conditionAv = (product.attributeValues ?? []).find((av) => av.code === "tinh_trang_san_pham");
  const itemCondition = CONDITION_SCHEMA[(conditionAv ? formatAttributeValue(conditionAv) : "") || ""] || CONDITION_SCHEMA["Mới"];
  const hasDiscount = !!defaultVariant && defaultVariant.discountPercent > 0;

  const offers =
    finalPrice > 0
      ? {
          "@type": "Offer",
          url: pageUrl,
          description: product.metaDescription || undefined,
          priceCurrency: "VND",
          price: finalPrice,
          sku: defaultVariant?.sku ? indoorSku(defaultVariant.sku) : undefined,
          availability: AVAILABILITY_SCHEMA[product.displayStockStatus || ""] || "https://schema.org/InStock",
          priceValidUntil,
          validFrom: product.createdAt,
          seller: { "@id": `${BASE_URL}/#organization` },
          itemCondition,
          hasMerchantReturnPolicy: MERCHANT_RETURN_POLICY,
          shippingDetails: MERCHANT_SHIPPING_DETAILS,
          priceSpecification: hasDiscount
            ? { "@type": "UnitPriceSpecification", priceType: "https://schema.org/ListPrice", price: defaultVariant!.originalPrice, priceCurrency: "VND" }
            : undefined,
        }
      : undefined;

  const wikidata = ADDITIONAL_TYPE_BY_CATEGORY[categoryName] || (groupName ? ADDITIONAL_TYPE_BY_GROUP[groupName] : undefined);
  const brandName = product.brand?.name;
  const siblings = (product.capacitySiblings ?? []).filter((cs) => !cs.isCurrent);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${pageUrl}#product`,
    name: product.name,
    url: pageUrl,
    image: images.flatMap((img) => [img.url, ...Object.values(img.cropVariants || {})]),
    description: product.metaDescription || undefined,
    category: groupName ? `${groupName} > ${categoryName}` : categoryName,
    ...(wikidata ? { additionalType: wikidata } : {}),
    sku: defaultVariant?.sku ? indoorSku(defaultVariant.sku) : undefined,
    mpn: defaultVariant?.mpn || undefined,
    gtin: defaultVariant?.gtin || undefined,
    model: productLineName || undefined,
    brand: brandName ? { "@type": "Brand", name: brandName, ...(BRAND_SAME_AS[brandName] ? { sameAs: BRAND_SAME_AS[brandName] } : {}) } : undefined,
    manufacturer: brandName ? { "@type": "Organization", name: brandName, ...(BRAND_SAME_AS[brandName] ? { sameAs: BRAND_SAME_AS[brandName] } : {}) } : undefined,
    ...(totalWeightKg != null && totalWeightKg > 0 ? { weight: { "@type": "QuantitativeValue", value: totalWeightKg, unitText: "kg" } } : {}),
    ...(additionalProperty.length > 0 ? { additionalProperty } : {}),
    ...(aggregate.count > 0
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: aggregate.average, reviewCount: aggregate.count },
          review: reviews.slice(0, 10).map((r) => ({
            "@type": "Review",
            datePublished: r.createdAt,
            reviewRating: { "@type": "Rating", ratingValue: r.rating },
            author: { "@type": "Person", name: r.reviewerName },
            reviewBody: r.comment,
          })),
        }
      : {}),
    ...(siblings.length > 0
      ? { isSimilarTo: siblings.map((cs) => ({ "@type": "Product", "@id": `${BASE_URL}/san-pham/${cs.slug}#product`, name: cs.name, url: `${BASE_URL}/san-pham/${cs.slug}` })) }
      : {}),
    ...(related.length > 0
      ? { isRelatedTo: related.map((rp) => ({ "@type": "Product", "@id": `${BASE_URL}/san-pham/${rp.slug}#product`, name: rp.name, url: `${BASE_URL}/san-pham/${rp.slug}` })) }
      : {}),
    offers,
  };
}
