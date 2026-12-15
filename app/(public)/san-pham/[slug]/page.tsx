import type { Metadata } from "next";
import { resolveProductPathFromDb, ResolvedEntity } from "@/modules/catalog/presentation/resolveProductPath";
import { PRODUCT_STATUS, ProductWithRelations } from "@/modules/catalog/domain";
import { ProductDetailModule } from "@/modules/catalog/presentation/components/public/ProductDetailModule";
import { ProductListModule } from "@/modules/catalog/presentation/components/public/ProductListModule";
import { BASE_URL } from "@/shared/lib/seo-schema";
import { excerptFromRichText } from "@/shared/lib/rich-text";
import { primaryImageUrl } from "@/shared/lib/image-asset";
import { isNoindex } from "@/shared/lib/indexability";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { PUBLIC_UI_COOKIE, PUBLIC_UI_NEW, isPublicUiNew } from "@/shared/lib/admin-ui";
import { ProductDetailRex } from "@/modules/catalog/presentation/components/public/rex/product-detail-rex";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};


function metadataForEntity(entity: ResolvedEntity, slug: string): Metadata {
  const pageUrl = `${BASE_URL}/san-pham/${slug}`;
  const alternates = { canonical: pageUrl };

  if (!entity) return {};

  // Shared by both branches below — group/category/brand/hp_page already
  // appended this to the <title> tag (not to og/twitter, see the comment
  // further down on why). Product pages never got it: a real competitor
  // check (dienmayxanh.com, dienmaycholon.com, maylanh24h.com.vn — all 3,
  // same Daikin FTKB25ZVMV-class SKU, 2026-09-28) shows every one of them
  // carries a freshness/model-year cue on the PRODUCT title too, not just
  // category pages — ELC was the only one missing it at this level.
  const now = new Date();
  const freshness = `${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;

  if (entity.type === "product") {
    const product = entity.data;
    // Archived products 404 (see the page component below) — no metadata
    // to build, the not-found boundary owns the response from here.
    if (product.status === PRODUCT_STATUS.ARCHIVED) return {};

    const title = product.metaTitle || product.name;
    // Fall back to an excerpt of the product's own body copy rather than
    // leaving the description empty — most products never get a hand-written
    // metaDescription filled in by admin.
    const description = product.metaDescription || excerptFromRichText(product.description);
    const image = primaryImageUrl(product.images);
    return {
      title: `${title} - ${freshness}`,
      description,
      alternates,
      openGraph: {
        type: "website",
        title,
        description,
        url: pageUrl,
        images: image ? [{ url: image }] : undefined,
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: image ? [image] : undefined,
      },
    };
  }

  // group/category/brand — same listing-page metadata shape
  const data = entity.data;
  const title = data.metaTitle || data.name;
  // Same fallback as the product page above: most categories/groups/brands
  // never get a hand-written metaDescription, so fall back to an excerpt
  // of the page's own body copy (heroContent in ProductListModule) rather
  // than shipping an empty <meta description> — was the case for e.g.
  // "Nhà thông minh" until this fix.
  const description = data.metaDescription || excerptFromRichText(data.content);
  const image = entity.type === "brand" ? entity.data.logoUrl : entity.data.imageUrl;
  // Tháng/năm hiện tại nhét vào title (freshness computed once, above —
  // 2026-09-28: giờ áp dụng luôn cho product, trước đây chỉ category/group/
  // brand/hp_page) — mô phỏng đúng pattern quan sát được trên
  // dienmayxanh.com (vd "Mua máy lạnh Daikin giá rẻ... - 09/2026"), tín
  // hiệu "giá/tồn kho đang cập nhật" cho người tìm kiếm. Route này
  // force-dynamic (không cache/ISR) nên `new Date()` luôn đúng thời điểm
  // request thật, không bị đóng băng theo lúc build.
  //
  // KHÔNG nối "| SITE_NAME" ở đây — quan sát thật trên Google (2026-09-25):
  // khi title có "| Điện máy ELC" mà dòng site-name phía trên kết quả tìm
  // kiếm đã tự hiển thị "Điện máy ELC" rồi, Google coi đó là trùng lặp và
  // tự cắt cụm này khi render — tức phần đó gần như luôn vô nghĩa để giữ.
  // Bỏ hẳn nó, giữ freshness sát ngay sau tên trang, để phần Google có khả
  // năng giữ nguyên là phần có giá trị thật (ngày tháng), không lãng phí
  // ký tự cho thứ Google tự xoá.
  return {
    title: `${title} - ${freshness}`,
    description,
    alternates,
    openGraph: {
      type: "website",
      title,
      description,
      url: pageUrl,
      images: image ? [{ url: image }] : undefined,
    },
  };
}

// Filter/search/sort query params make this a distinct view of the same
// listing — canonicalize back to the clean URL + noindex (still follow, so
// crawl budget isn't wasted on the near-infinite filter-combination space)
// per Google's own faceted-navigation guidance, and the decision already
// locked in elc_new_product_model_decided_2026_07_17.
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const sp = await searchParams;
  const hasFilterParams = Object.keys(sp).some(
    (key) => key === "search" || key === "min_price" || key === "max_price" || key === "sort_by" || key === "brand_ids" || key.startsWith("attr_"),
  );
  if (hasFilterParams) {
    return {
      robots: { index: false, follow: true },
      alternates: { canonical: `${BASE_URL}/san-pham/${slug}` },
    };
  }

  const resolved = await resolveProductPathFromDb(slug);
  const metadata = metadataForEntity(resolved, slug);

  if (resolved && (await isNoindex(`/san-pham/${slug}`))) {
    return { ...metadata, robots: { index: false, follow: true } };
  }

  return metadata;
}

export default async function FlatSlugPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;

  const resolved = await resolveProductPathFromDb(slug);

  if (!resolved) {
    notFound();
  }

  if (resolved.type === "product") {
    const product = resolved.data as ProductWithRelations;
    // Discontinued: keep the URL, don't render it live forever (matches
    // the "unpublish stays 200 forever" bug fixed for production — see
    // Phần A of the SEO audit). No soft-404 redirect to a shared page —
    // 404 stays at this exact URL.
    if (product.status === PRODUCT_STATUS.ARCHIVED) {
      notFound();
    }
    // Giao diện mới sau công tắc public_ui (elc-temp#115); URL, metadata và 404 giữ nguyên.
    if ((await cookies()).get(PUBLIC_UI_COOKIE)?.value === PUBLIC_UI_NEW) {
      return <ProductDetailRex product={product} />;
    }
    return <ProductDetailModule product={product} />;
  }

  // Nhóm, danh mục, thương hiệu: giao diện mới mặc định, cookie public_ui=old ra bản cũ (elc-temp#115). Dữ liệu, JSON-LD, URL như nhau.
  const useRex = isPublicUiNew((await cookies()).get(PUBLIC_UI_COOKIE)?.value);
  return <ProductListModule entity={resolved} searchParams={sp} variant={useRex ? "rex" : "old"} />;
}
