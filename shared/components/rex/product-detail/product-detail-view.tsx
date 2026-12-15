import type { ReactNode } from "react";
import { formatAttributeValue, formatPrice, type ProductVariant, type ProductWithRelations } from "@/modules/catalog/domain";
import { ProductImageGallery } from "@/modules/catalog/presentation/components/public/ProductImageGallery";
import { ProductVariantSwitcher } from "@/modules/catalog/presentation/components/public/ProductVariantSwitcher";
import { Breadcrumbs } from "@/shared/components/organisms/layout/user/breadcrumbs";
import { PreviewContent } from "@/shared/components/organisms/layout/user/preview-content";
import { ProductFloatingBar } from "@/shared/components/organisms/layout/user/product-floating-bar";
import { MonoLabel } from "@/shared/components/rex/patterns/mono-label";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { BASE_URL } from "@/shared/lib/seo-schema";
import { primaryImageUrl } from "@/shared/lib/image-asset";
import type { Contact } from "@/modules/contact/domain/types";

import { SpecTable, type SpecGroup } from "./spec-table";

/** Gom thuộc tính có giá trị thành nhóm theo `groupLabel`, giữ thứ tự gốc. */
export function groupSpecs(product: ProductWithRelations): SpecGroup[] {
  const groups: SpecGroup[] = [];
  for (const av of product.attributeValues ?? []) {
    const has = av.valueText || av.valueNumber != null || av.valueBoolean != null || (av.valueOptions && av.valueOptions.length > 0);
    if (!has) continue;
    const label = av.groupLabel ?? null;
    let g = groups.find((x) => x.label === label);
    if (!g) groups.push((g = { label, rows: [] }));
    g.rows.push({ id: av.id, name: av.name, value: formatAttributeValue(av) });
  }
  return groups;
}

/**
 * Trang chi tiết sản phẩm, giao diện mới (Rex). Chỉ bày; dữ liệu, JSON-LD và các khối có hành vi
 * (ảnh, biến thể, đánh giá, câu hỏi, dịch vụ) do bên gọi đưa vào. Mọi khối là Pane, cách nhau 6px.
 */
export function ProductDetailView({
  product, category, modelCode, contacts, finalPrice, defaultVariant, related, faqs, reviews, services, currentYear,
}: {
  product: ProductWithRelations;
  category: { id: string; name: string; slug: string };
  modelCode: string | null;
  contacts: Contact[];
  finalPrice: number | null;
  defaultVariant: ProductVariant | null | undefined;
  related: ReactNode;
  faqs: ReactNode;
  reviews: ReactNode;
  services: ReactNode;
  currentYear: number;
}) {
  const images = product.images ?? [];
  const specs = groupSpecs(product);
  const highlights = (product.highlights ?? []).filter((h) => h.trim());
  const hasPrice = !!finalPrice && finalPrice > 0;
  const breadcrumbItems = [
    { label: "Sản phẩm", href: "/san-pham" },
    { label: category.name, href: `/san-pham/${category.slug}` },
    { label: product.name, href: `/san-pham/${product.slug}`, active: true },
  ];

  return (
    <main className="flex w-full min-w-0 flex-col gap-1.5 bg-background p-1.5 pb-24 md:pb-1.5">
      <div className="px-4 py-2">
        <Breadcrumbs items={breadcrumbItems} />
      </div>

      <section aria-labelledby="pd-head" className="grid min-w-0 gap-1.5 lg:grid-cols-2">
        <div className="min-w-0 rounded-xl bg-card p-6">
          <ProductImageGallery
            images={images}
            fallbackAlt={`${product.name} ${defaultVariant?.sku ? `(${defaultVariant.sku})` : ""} - ${product.brand?.name || "ELC"} - Điện máy ELC`}
            shareUrl={`${BASE_URL}/san-pham/${product.slug}`}
            shareTitle={product.name}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-4 rounded-xl bg-card p-6">
          {product.brand?.name && <MonoLabel>{product.brand.name}</MonoLabel>}
          <h1 id="pd-head" className="text-2xl font-normal tracking-tight wrap-anywhere md:text-4xl">
            {product.name}
          </h1>
          {modelCode && <p className="font-mono text-sm wrap-anywhere text-muted-foreground">Mã model: {modelCode}</p>}
          <p className={hasPrice ? "font-mono text-2xl" : "text-base text-muted-foreground"}>
            {hasPrice ? formatPrice(finalPrice) : "Liên hệ báo giá"}
          </p>
          <ProductVariantSwitcher
            product={product}
            variants={product.variants ?? []}
            options={product.options ?? []}
            contacts={contacts}
          />
        </div>
      </section>

      {highlights.length > 0 && (
        <Pane title="Đặc điểm nổi bật">
          <ul className="flex flex-col gap-2 text-sm">
            {highlights.map((h, i) => (
              <li key={i}>{h}</li>
            ))}
          </ul>
        </Pane>
      )}

      {specs.length > 0 && (
        <Pane title="Thông số kỹ thuật">
          <SpecTable caption={`Thông số kỹ thuật của ${product.name}`} groups={specs} />
        </Pane>
      )}

      {services}

      {product.description && (
        <Pane title="Mô tả sản phẩm">
          {/* Toàn bộ mô tả nằm trong HTML (cho công cụ tìm kiếm); chỉ gập bằng details. */}
          <details className="group">
            <summary className="cursor-pointer text-sm text-muted-foreground group-open:hidden">Xem thêm</summary>
            <div className="max-w-2xl">
              <PreviewContent content={product.description} fallbackAlt={product.name} size="lg" />
            </div>
          </details>
        </Pane>
      )}

      {reviews}
      {faqs}
      {related}

      <footer className="flex flex-col items-start justify-between gap-2 px-4 py-4 text-sm text-muted-foreground md:flex-row">
        <small>&copy; {currentYear} Điện máy ELC.</small>
      </footer>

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
    </main>
  );
}
