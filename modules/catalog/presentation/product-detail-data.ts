// Dữ liệu và JSON-LD của trang chi tiết sản phẩm, dùng chung cho giao diện cũ và mới (elc-temp#115).
import { resolveProductDisplayPrice, resolveDefaultVariant, formatAttributeValue, type ProductWithRelations } from "@/modules/catalog/domain";
import { getRelatedProducts } from "@/modules/catalog/presentation/getRelatedProducts";
import { getContactsAction } from "@/modules/contact/presentation/actions";
import { getReviewsAction } from "@/modules/review";
import { getProductLineByIdAction } from "@/modules/product-line/presentation/actions";
import { getCategoryByIdAction } from "@/modules/category/presentation/actions";
import { AVAILABILITY_SCHEMA, BASE_URL, BRAND_SAME_AS } from "@/shared/lib/seo-schema";
import { getFAQsAction } from "@/modules/faq";

const CONDITION_SCHEMA: Record<string, string> = {
  "Mới": "https://schema.org/NewCondition",
  "Cũ": "https://schema.org/UsedCondition",
};

// additionalType — Wikidata entity link, language-independent disambiguation
// of what a product fundamentally IS (not a Google rich-result requirement,
// an entity-SEO/AI-understanding technique). Every QID below verified real
// 2026-09-30 by reading its actual wikidata.org description against this
// catalog's real products — never guessed. Checked category name first
// (more specific — needed for "Nhà thông minh", whose 4 categories are
// genuinely different device concepts, not sub-types of one thing), group
// name as fallback (fits "Máy lạnh" — every product in it really is the
// same concept, an air conditioner).
const ADDITIONAL_TYPE_BY_CATEGORY: Record<string, string> = {
  "Bảng điều khiển": "https://www.wikidata.org/wiki/Q107894145", // smart hub — "control center for a smart home"
  "Công tắc thông minh": "https://www.wikidata.org/wiki/Q962420", // light switch — "operate electric lights, permanently connected equipment, or electrical outlets"
  "Cảm biến thông minh": "https://www.wikidata.org/wiki/Q167676", // sensor — general enough to cover both real products (presence + door sensor)
  "Remote cầm tay": "https://www.wikidata.org/wiki/Q185091", // remote control — "handheld device... to control another device remotely"
};
const ADDITIONAL_TYPE_BY_GROUP: Record<string, string> = {
  "Máy lạnh": "https://www.wikidata.org/wiki/Q1265533", // air conditioner
  "Cấp khí tươi thu hồi nhiệt": "https://www.wikidata.org/wiki/Q1601523", // energy recovery ventilator — "fan-driven unit with a heat exchanger"
  "Máy lọc nước": "https://www.wikidata.org/wiki/Q116798568", // point of use water filter — "domestic drinking water filter"
};

// Real policy per /chinh-sach-doi-tra-va-hoan-tien (verified 2026-10-01,
// corrected from an earlier "no returns accepted" value that contradicted
// this published page): 3 ngày kể từ khi nhận hàng, đổi khi ELC giao sai
// (màu/size/mã hàng nội địa, sai hàng với hàng nhập khẩu), hoàn tiền khi
// lỗi NSX hoặc hư hỏng do vận chuyển — not an unconditional "any reason"
// window, but schema.org's MerchantReturnPolicy has no finer-grained
// category than FiniteReturnWindow for that; returnPolicyUrl carries
// shoppers to the real conditions. Google penalizes inaccurate return/
// shipping markup, so this must track the live page, not a guessed value.
export const MERCHANT_RETURN_POLICY = {
  "@type": "MerchantReturnPolicy",
  applicableCountry: "VN",
  returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
  merchantReturnDays: 3,
  returnPolicyUrl: `${BASE_URL}/chinh-sach-doi-tra-va-hoan-tien`,
};

// Site-wide default (no per-zone fee/time data exists any more): free
// shipping, dispatched within 0-1 day, delivered within 1-7 days. Shared by
// the detail page's Offer and the list pages' ItemList Offers.
export const MERCHANT_SHIPPING_DETAILS = {
  "@type": "OfferShippingDetails",
  shippingRate: { "@type": "MonetaryAmount", value: "0", currency: "VND" },
  shippingDestination: { "@type": "DefinedRegion", addressCountry: "VN" },
  deliveryTime: {
    "@type": "ShippingDeliveryTime",
    handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
    transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 7, unitCode: "DAY" },
  },
};

async function getCachedProductDetailData() {
  const { data: rawContacts } = await getContactsAction();
  const contacts = (rawContacts || []).filter((c) => c.isActive);

  return {
    contacts,
    currentYear: new Date().getFullYear(),
    // No admin-configured promotion end-date exists anywhere in the catalog
    // to source a real one from (checked: product_variants has no
    // expiry/sale-end column) — Google's own guidance is this is
    // "recommended, not required" on Offer (GSC shows it as a warning, not
    // an error, when absent), and a rolling near-future window is standard
    // practice for a price with no fixed promo end. Computed here (not
    // inline in JSX) since Date.now() during render trips the
    // react-hooks/purity rule; route is force-dynamic (no ISR) so this is
    // never stale by the time Google actually re-crawls.
    priceValidUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
  };
}

export function groupAttributes(product: ProductWithRelations) {
    const rows = (product.attributeValues || []).filter(
      (av) =>
        av.valueText ||
        av.valueNumber != null ||
        av.valueBoolean != null ||
        (av.valueOptions && av.valueOptions.length > 0),
    );
    const groups: { label: string | null; rows: typeof rows }[] = [];
    for (const av of rows) {
      let group = groups.find((g) => g.label === (av.groupLabel ?? null));
      if (!group) {
        group = { label: av.groupLabel ?? null, rows: [] };
        groups.push(group);
      }
      group.rows.push(av);
    }
    return groups;
}

export async function loadProductDetail(product: ProductWithRelations) {
  const { contacts, currentYear, priceValidUntil } = await getCachedProductDetailData();
  const [relatedProducts, { data: reviews, aggregate }, { data: productLine }, { data: categoryWithGroup }, { data: faqs }] = await Promise.all([
    getRelatedProducts(product),
    getReviewsAction("product", product.id),
    product.productLineId ? getProductLineByIdAction(product.productLineId) : Promise.resolve({ data: null }),
    product.category?.id ? getCategoryByIdAction(product.category.id) : Promise.resolve({ data: null }),
    getFAQsAction("product", product.id),
  ]);
  return {
    contacts,
    currentYear,
    priceValidUntil,
    relatedProducts,
    reviews,
    aggregate,
    productLine,
    categoryWithGroup,
    faqs,
    attributeGroups: groupAttributes(product),
    finalPrice: resolveProductDisplayPrice(product),
    defaultVariant: resolveDefaultVariant(product),
    images: product.images || [],
  };
}

export type ProductDetailData = Awaited<ReturnType<typeof loadProductDetail>>;

export function buildProductSchema(product: ProductWithRelations, d: ProductDetailData) {
  const { priceValidUntil, relatedProducts, reviews, aggregate, productLine, categoryWithGroup, attributeGroups, finalPrice, defaultVariant, images } = d;
  const category = product.category!;
        const pageUrl = `${BASE_URL}/san-pham/${product.slug}`;

        // Structured spec rows for Rich Results/AI Overviews — mirrors the
        // spec tab above, sourced from attribute_values (not the retired
        // specs jsonb).
        const additionalProperty = attributeGroups.flatMap((g) => g.rows).map((av) => ({
          "@type": "PropertyValue",
          name: av.name,
          value: formatAttributeValue(av),
          ...(av.unit ? { unitText: av.unit } : {}),
        }));

        // Google's own guidance: apps expecting weight/width/height want the
        // dedicated Product property, not the generic PropertyValue bag —
        // additionalProperty alone is weaker signal for these. Split-system
        // AC units (the bulk of the catalog) carry indoor+outdoor as two
        // separate attribute rows (trong_luong_dan_lanh/trong_luong_dan_nong)
        // — sum both for the real total shipped weight; single-unit products
        // (water filters, smarthome devices) just use trong_luong alone.
        // Omit entirely rather than guess when neither is present.
        const allAv = attributeGroups.flatMap((g) => g.rows);
        const indoorWeight = allAv.find((av) => av.code === "trong_luong_dan_lanh")?.valueNumber;
        const outdoorWeight = allAv.find((av) => av.code === "trong_luong_dan_nong")?.valueNumber;
        const singleWeight = allAv.find((av) => av.code === "trong_luong")?.valueNumber;
        const totalWeightKg =
          indoorWeight != null && outdoorWeight != null
            ? indoorWeight + outdoorWeight
            : (indoorWeight ?? outdoorWeight ?? singleWeight ?? undefined);

        const conditionAv = (product.attributeValues || []).find((av) => av.code === "tinh_trang_san_pham");
        const conditionValue = conditionAv ? formatAttributeValue(conditionAv) : undefined;
        const itemCondition = CONDITION_SCHEMA[conditionValue || ""] || CONDITION_SCHEMA["Mới"];

        // variants.sku is warehouse shorthand for the indoor+outdoor unit
        // pair (e.g. "FTKB35ZVMV / RKB35ZVMV") — not a single merchant
        // identifier, so schema.org sku here takes just the indoor half
        // (the model customers actually search for) rather than that
        // slash-joined pair.
        const indoorSku = (sku: string) => sku.split("/")[0]?.trim() || undefined;

        const hasDiscount = !!defaultVariant && defaultVariant.discountPercent > 0;

        // Always a single Offer off the default variant, even for the small
        // set of products with >1 sellable variant (different Điện áp) —
        // Google's own guidance is that AggregateOffer isn't meant to
        // describe variants of one product (it's for the same product sold
        // by multiple merchants), and ProductGroup's variesBy has no
        // "voltage" dimension to fit this catalog's actual variant axis. A
        // single Offer keeps every page eligible for the Merchant Listing
        // rich result (Shopping tab, price/availability badge) at the cost
        // of the offer reflecting the default variant rather than whatever
        // the shopper has picked in the on-page switcher.
        const offers = finalPrice && finalPrice > 0
          ? {
              "@type": "Offer",
              url: pageUrl,
              // Google's Merchant Listing check wants a description on the
              // Offer itself, not only on the parent Product — reusing the
              // real per-product meta description already written for this
              // page rather than a generic filler.
              description: product.metaDescription || undefined,
              priceCurrency: "VND",
              price: finalPrice,
              sku: defaultVariant?.sku ? indoorSku(defaultVariant.sku) : undefined,
              availability: AVAILABILITY_SCHEMA[product.displayStockStatus || ""] || "https://schema.org/InStock",
              priceValidUntil,
              // Real date this offer became valid — the product's own
              // creation date, not today's date re-computed on every
              // render (which would silently "restart" every offer's
              // validFrom on every deploy).
              validFrom: product.createdAt,
              // References the same Organization @id every page already
              // shares (getOrganization in seo-schema.ts, emitted site-wide
              // via layout.tsx's @graph) — without this, nothing on the
              // Offer itself says ELC is who's actually selling it; Google
              // was left to infer that purely from page domain.
              seller: { "@id": `${BASE_URL}/#organization` },
              itemCondition,
              hasMerchantReturnPolicy: MERCHANT_RETURN_POLICY,
              shippingDetails: MERCHANT_SHIPPING_DETAILS,
              priceSpecification: hasDiscount
                ? {
                    "@type": "UnitPriceSpecification",
                    priceType: "https://schema.org/ListPrice",
                    price: defaultVariant!.originalPrice,
                    priceCurrency: "VND",
                  }
                : undefined,
            }
          : undefined;

        const productSchema = {
          "@context": "https://schema.org",
          "@type": "Product",
          // Explicit @id (not just a matching url) so a listing page's
          // nested Product stub for this same SKU (ProductListModule's
          // ItemList) resolves as the SAME graph entity, not two separate
          // near-duplicate Products Google has to infer are one thing.
          "@id": `${pageUrl}#product`,
          name: product.name,
          url: pageUrl,
          // Google's Merchant Listing guidance recommends multiple aspect
          // ratios per image (16:9, 4:3, 1:1) — cropVariants (only present
          // for images uploaded after elc-go's crop-on-upload shipped) adds
          // the 4:3/1:1 derivatives right after each original 16:9 photo.
          image: images.flatMap((img) => [img.url, ...Object.values(img.cropVariants || {})]),
          description: product.metaDescription || undefined,
          // Google's documented format for a text category is a
          // breadcrumb-style hierarchy ("Group > Category") — group is the
          // parent (e.g. "Máy lạnh"), category the child (e.g. "Máy lạnh
          // treo tường"), matching the same nav hierarchy Breadcrumbs shows.
          category: categoryWithGroup?.group?.name
            ? `${categoryWithGroup.group.name} > ${category.name}`
            : category.name,
          ...(() => {
            const wikidataUrl =
              ADDITIONAL_TYPE_BY_CATEGORY[category.name] ||
              (categoryWithGroup?.group?.name ? ADDITIONAL_TYPE_BY_GROUP[categoryWithGroup.group.name] : undefined);
            return wikidataUrl ? { additionalType: wikidataUrl } : {};
          })(),
          sku: defaultVariant?.sku ? indoorSku(defaultVariant.sku) : undefined,
          mpn: defaultVariant?.mpn || undefined,
          gtin: defaultVariant?.gtin || undefined,
          model: productLine?.name || undefined,
          brand: product.brand?.name
            ? {
                "@type": "Brand",
                name: product.brand.name,
                ...(BRAND_SAME_AS[product.brand.name] ? { sameAs: BRAND_SAME_AS[product.brand.name] } : {}),
              }
            : undefined,
          // Distinct schema.org property from brand (Daikin/LG/Menred/Acis
          // both brand AND manufacture their own products here — real fact,
          // not an assumption) — two separate typed signals confirming the
          // same thing outweighs relying on brand alone.
          manufacturer: product.brand?.name
            ? {
                "@type": "Organization",
                name: product.brand.name,
                ...(BRAND_SAME_AS[product.brand.name] ? { sameAs: BRAND_SAME_AS[product.brand.name] } : {}),
              }
            : undefined,
          ...(totalWeightKg != null && totalWeightKg > 0
            ? { weight: { "@type": "QuantitativeValue", value: totalWeightKg, unitText: "kg" } }
            : {}),
          ...(additionalProperty.length > 0 ? { additionalProperty } : {}),
          // aggregateRating requires ratingCount >= 1 per Google's guidelines
          // — omit entirely rather than emit a hollow 0/0 for a product with
          // no reviews yet.
          ...(aggregate.count > 0
            ? {
                aggregateRating: {
                  "@type": "AggregateRating",
                  ratingValue: aggregate.average,
                  reviewCount: aggregate.count,
                },
                review: reviews.slice(0, 10).map((r) => ({
                  "@type": "Review",
                  datePublished: r.createdAt,
                  reviewRating: { "@type": "Rating", ratingValue: r.rating },
                  author: { "@type": "Person", name: r.reviewerName },
                  reviewBody: r.comment,
                })),
              }
            : {}),
          // Both relatedProducts and capacitySiblings already render as real
          // <a> links on this page (ProductGrid / CapacitySelector below) —
          // Google follows those regardless — but neither was ever declared
          // structurally, so a crawler reading ONLY this page's JSON-LD had
          // no signal these exist. isSimilarTo: same product line, different
          // HP/capacity (the precise, curated set the capacity switcher
          // uses) — schema.org's fit for "directly comparable alternative,
          // same family". isRelatedTo: the broader cross-sell set (same
          // line -> same category -> same brand fallback chain, see
          // getRelatedProducts) — schema.org's fit for "connected but not
          // a direct swap". @id matches each sibling/related product's own
          // detail-page @id so these resolve as the same graph entities,
          // not floating duplicate stubs.
          ...((product.capacitySiblings ?? []).length > 0
            ? {
                isSimilarTo: (product.capacitySiblings ?? [])
                  .filter((cs) => !cs.isCurrent)
                  .map((cs) => ({
                    "@type": "Product",
                    "@id": `${BASE_URL}/san-pham/${cs.slug}#product`,
                    name: cs.name,
                    url: `${BASE_URL}/san-pham/${cs.slug}`,
                  })),
              }
            : {}),
          ...(relatedProducts.length > 0
            ? {
                isRelatedTo: relatedProducts.map((rp) => ({
                  "@type": "Product",
                  "@id": `${BASE_URL}/san-pham/${rp.slug}#product`,
                  name: rp.name,
                  url: `${BASE_URL}/san-pham/${rp.slug}`,
                })),
              }
            : {}),
          offers,
        };

  return productSchema;
}
