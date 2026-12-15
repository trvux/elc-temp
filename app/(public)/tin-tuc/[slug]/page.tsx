import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getProductsAction } from "@/modules/catalog/presentation/actions";
import { PRODUCT_STATUS, resolveProductDisplayPrice } from "@/modules/catalog/domain";
import { ProductCard } from "@/modules/catalog/presentation/components/ProductCard";
import { Prose } from "@/shared/components/rex/blocks/prose";
import { ShareButton as ShareButtonRex } from "@/shared/components/rex/blocks/share-button";
import { ProductCardRex } from "@/shared/components/rex/product-list/product-card-rex";
import { BuyNowButton } from "@/shared/components/organisms/layout/user/buy-now-button";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { getGroupsAction } from "@/modules/group/presentation/actions";
import { getNewsAction, getNewsBySlugAction } from "@/modules/news/presentation/actions";
import { Breadcrumbs } from "@/shared/components/organisms/layout/user/breadcrumbs";
import { PreviewContent } from "@/shared/components/organisms/layout/user/preview-content";
import { ScrollToTop } from "@/shared/components/organisms/layout/user/scroll-to-top";
import { ShareButton } from "@/shared/components/organisms/layout/user/share-button";
import Image from "next/image";
import { primaryImageUrl } from "@/shared/lib/image-asset";
import {
  matchLinksByName,
  type NamedLink,
} from "@/shared/lib/content-relevance";
import { unwrapActionResult } from "@/shared/lib/action-result";
import { getExcerptFromContent } from "@/shared/lib/rich-text";
import { BASE_URL, SEOSchema, toJsonLdHtml } from "@/shared/lib/seo-schema";
import { FAQAccordion, getFAQsAction } from "@/modules/faq";
import { ArrowLeft, ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cn } from "@/shared/lib/utils";
import { ArrowRight } from "lucide-react";
import { PUBLIC_UI_COOKIE, isPublicUiNew } from "@/shared/lib/admin-ui";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { ArticlePage } from "@/shared/components/rex/article/article-page";
import { FaqPane } from "@/shared/components/rex/article/faq-pane";
import { formatArticleDate } from "@/shared/components/rex/article/format";
import { RelatedNews } from "@/shared/components/rex/article/related-news";

// Design System / Style Constants
const STYLES = {
  main: "w-full bg-background min-h-screen",
  // The old GridSection component (dashed-line + diamond dividers between
  // sections) was removed entirely (2026-09-24) — sections are now
  // separated by plain spacing only. Every section below is a plain div
  // pair sharing this container class, plus its own py-* override.
  sectionContainer:
    "mx-auto h-full w-full max-w-350 min-[112.5rem]:max-w-384 px-4 md:px-6 lg:px-12 relative",
  footer:
    "w-full flex flex-col md:flex-row justify-between items-center gap-6 text-muted-foreground",
};

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

// Lighter than getCachedNewsDetailData below (which also fetches related
// news/products) — generateMetadata only needs the news item itself.
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const newsItem = await getNewsBySlugAction(slug).then(unwrapActionResult);
  if (!newsItem || !newsItem.isPublished) return {};

  const title = newsItem.metaTitle || `${newsItem.title} | Điện máy ELC`;
  const description =
    newsItem.metaDescription || getExcerptFromContent(newsItem.content, undefined);
  const image = primaryImageUrl(newsItem.images);
  const pageUrl = `${BASE_URL}/tin-tuc/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      type: "article",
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

async function getCachedNewsDetailData(slug: string) {
  const allNews = await getNewsAction({ isPublished: true }).then(unwrapActionResult);
  const newsItemIndex = (allNews ?? []).findIndex((n) => n.slug === slug);

  if (newsItemIndex === -1) {
    const newsItem = await getNewsBySlugAction(slug).then(unwrapActionResult);
    return {
      newsItem,
      relatedNews: [],
      relatedProducts: [],
      relatedProductsEntity: null,
      relatedProductsTotal: 0,
      currentYear: new Date().getFullYear(),
    };
  }

  const newsItem = allNews[newsItemIndex];

  // Lấy tin tức liên quan theo category_id (nếu có), loại trừ bài hiện tại.
  // Bổ sung các bài viết khác nếu không đủ 3 bài.
  const sameCategoryNews = newsItem.categoryId
    ? allNews.filter(
        (n) => n.categoryId === newsItem.categoryId && n.slug !== slug,
      )
    : [];
  // Khi newsItem không có categoryId (hiện tại 0/117 bài có), so sánh
  // "n.categoryId !== newsItem.categoryId" là null !== null -> luôn false,
  // nên fallback từng bị loại sạch, relatedNews luôn rỗng cho MỌI bài. Chỉ
  // loại theo category khi bài hiện tại THẬT SỰ có category để tránh trùng
  // với sameCategoryNews ở trên; không có category thì lấy mọi bài khác.
  const fallbackNews = allNews.filter(
    (n) => n.slug !== slug && (!newsItem.categoryId || n.categoryId !== newsItem.categoryId),
  );
  const relatedNews = [...sameCategoryNews, ...fallbackNews].slice(0, 3);

  // "Sản phẩm liên quan": ưu tiên category_id nếu admin đã gán trực tiếp (chính
  // xác tuyệt đối); nếu chưa gán (hiện tại 0/94 bài có category_id — chưa ai gắn
  // tay), rơi về khớp theo tên category/group xuất hiện nguyên văn trong tiêu đề.
  // Lấy MỘT category/group khớp tốt nhất rồi hiển thị đầy đủ sản phẩm của nó
  // (không chặn ở vài sản phẩm) — nếu nhiều hơn ngưỡng preview thì kèm link
  // "Xem tất cả" sang trang category/group đó, giống hệt cách trang chủ đã làm.
  const RELATED_PRODUCTS_PREVIEW = 15;

  const [allCategories, groupsRes] = await Promise.all([
    getCategoriesAction().then(unwrapActionResult),
    getGroupsAction(),
  ]);
  const allGroups = groupsRes.data || [];
  type EntityCandidate = NamedLink & { id: string; type: "category" | "group" };
  const entityCandidates: EntityCandidate[] = [
    ...allCategories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      type: "category" as const,
    })),
    ...allGroups.map((g) => ({
      id: g.id,
      name: g.name,
      slug: g.slug,
      type: "group" as const,
    })),
  ];
  const matchedEntity = newsItem.categoryId
    ? entityCandidates.find(
        (c) => c.type === "category" && c.id === newsItem.categoryId,
      )
    : matchLinksByName(newsItem.title, entityCandidates, 1)[0];

  let relatedProducts: Awaited<ReturnType<typeof getProductsAction>>["data"] =
    [];
  let relatedProductsEntity: EntityCandidate | null = null;
  let relatedProductsTotal = 0;

  if (matchedEntity) {
    const categoryIds =
      matchedEntity.type === "category"
        ? [matchedEntity.id]
        : allCategories
            .filter(
              (c) =>
                c.groupId === matchedEntity.id &&
                !c.isHidden,
            )
            .map((c) => c.id);

    if (categoryIds.length > 0) {
      const { data: products, totalCount } = await getProductsAction({
        categoryIds,
        status: PRODUCT_STATUS.PUBLISHED,
        limit: RELATED_PRODUCTS_PREVIEW,
        offset: 0,
      });
      relatedProducts = products;
      relatedProductsTotal = totalCount;
      relatedProductsEntity = matchedEntity;
    }
  }

  const currentYear = new Date().getFullYear();

  return {
    newsItem,
    relatedNews,
    relatedProducts,
    relatedProductsEntity,
    relatedProductsTotal,
    currentYear,
  };
}

export default async function NewsDetailPage({ params }: PageProps) {
  const { slug } = await params;

  // Fetch current news detail using the cached helper
  const {
    newsItem,
    relatedNews,
    relatedProducts,
    relatedProductsEntity,
    relatedProductsTotal,
    currentYear,
  } = await getCachedNewsDetailData(slug);

  if (!newsItem || !newsItem.isPublished) {
    notFound();
  }

  // FAQ rows for this article. Each answer is the paragraph already shown under
  // the matching question heading, so the FAQPage markup mirrors visible text.
  const { data: faqs } = await getFAQsAction("news", newsItem.id);
  const faqSchema = faqs.length > 0 ? SEOSchema.getFAQPage(faqs) : null;

  const title = newsItem.title || "Tin tức";
  const createdAt = newsItem.createdAt || "";

  const formattedDate = createdAt
    ? new Date(createdAt).toLocaleDateString("vi-VN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  const articleSchema = SEOSchema.getArticle({
    title,
    slug,
    description:
      newsItem.metaDescription || newsItem.excerpt || getExcerptFromContent(newsItem.content, undefined),
    images: newsItem.images,
    datePublished: newsItem.createdAt,
    dateModified: newsItem.updatedAt,
  });

  const useRex = isPublicUiNew((await cookies()).get(PUBLIC_UI_COOKIE)?.value);
  if (useRex) {
    return (
      <main className="p-1.5">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", ...articleSchema }) }}
        />
        {faqSchema && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", ...faqSchema }) }}
          />
        )}
        <ArticlePage
          back={{ href: "/tin-tuc", label: "Tất cả tin tức" }}
          crumbs={[{ label: "Tin tức", href: "/tin-tuc" }, { label: title }]}
          title={title}
          titleAlign={newsItem.titleAlign}
          dateISO={createdAt}
          dateLabel={formattedDate}
          share={<ShareButtonRex url={`${BASE_URL}/tin-tuc/${slug}`} title={title} />}
          body={<Prose content={newsItem.content} fallbackAlt={title} />}
          extras={
            <>
              <FaqPane faqs={faqs} />
              {relatedProducts.length > 0 && (
                <Pane
                  title="Sản phẩm liên quan"
                  action={
                    relatedProductsEntity && relatedProductsTotal > relatedProducts.length ? (
                      <Link
                        href={`/san-pham/${relatedProductsEntity.slug}`}
                        prefetch={false}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-lg text-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        Xem tất cả {relatedProductsTotal} sản phẩm
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Link>
                    ) : undefined
                  }
                >
                  <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                    {relatedProducts.map((p) => (
                      <li key={p.id} className="min-w-0">
                        <ProductCardRex product={p} action={<BuyNowButton productId={p.id} productName={p.name} productSlug={p.slug} salePrice={resolveProductDisplayPrice(p)} className="w-full" />} />
                      </li>
                    ))}
                  </ul>
                </Pane>
              )}
              <RelatedNews
                items={relatedNews.map((n) => {
                  const image = primaryImageUrl(n.images);
                  return {
                    id: n.id,
                    href: `/tin-tuc/${n.slug}`,
                    title: n.title,
                    dateISO: n.createdAt,
                    dateLabel: formatArticleDate(n.createdAt),
                    image: image ? { src: image, alt: n.title } : undefined,
                  };
                })}
              />
            </>
          }
        />
      </main>
    );
  }

  return (
    <main className={STYLES.main}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", ...articleSchema }) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", ...faqSchema }) }}
        />
      )}
      {/* Khối 1: Chi tiết bài viết */}
      <div id="news-detail-content" className="w-full relative">
        <div className={cn(STYLES.sectionContainer, "py-10 md:py-16")}>
        {/* Body copy stays at max-w-2xl (672px, closest Tailwind step to
            Linear's measured 624px blog column) for readability, but the
            header block (back link/date/title) and article are allowed to
            widen fluidly — matching Linear's own h1, which is NOT stepped:
            width = min(900px, 100% - 3rem) at every viewport from 500px to
            1920px (dense sweep, ~20 widths), never jumping the way a
            sm:/md:/lg: breakpoint would (a first attempt using stepped
            md:/lg: classes visibly mismatched Linear at in-between
            widths). A single max-w-[Nrem] (no breakpoint variants)
            reproduces that fluid-then-capped curve here, since this
            wrapper already sits inside sectionContainer's own padding, so
            "100%" is already viewport-relative.

            The cap is 56.25rem (900px) — Linear's own exact number.
            Getting here took 3 attempts: Google Fonts' "Inter" rendered the
            A/B test string at 907px unwrapped (9% over cap). Self-hosting
            fontsource's "Inter Variable" build brought that to 892px
            (still over). Self-hosting Linear's OWN served font file
            directly — fetched from static.linear.app's actual network
            request, not a same-named package from a different vendor/
            build (see app/layout.tsx, 2026-09-25) — brought it to 828.9px,
            matching Linear's own 834.7px within measurement noise. Full
            viewport sweep (500-1920px) now matches Linear's wrap points at
            every checked width. Body text's max-w-2xl doesn't need this —
            Linear's paragraph column is a flat 624px, no fluid range below
            that cap. */}
        <article className="max-w-[56.25rem] mx-auto w-full flex flex-col gap-6 animate-fade-in-up">
          <header>
            <Link
              href="/tin-tuc"
              className="group inline-flex items-center gap-2 type-legal text-muted-foreground hover:text-foreground transition-colors mb-4"
            >
              <ArrowLeft className="w-3 h-3 transition-transform group-hover:-translate-x-0.5" />
              <span>Quay lại danh sách tin tức</span>
            </Link>
            <div className="flex items-center justify-between gap-3 mb-2">
              {formattedDate ? (
                <time
                  dateTime={createdAt}
                  className="type-caption text-muted-foreground/60"
                >
                  {formattedDate}
                </time>
              ) : (
                <span />
              )}
              <ShareButton url={`${BASE_URL}/tin-tuc/${slug}`} title={title} />
            </div>
            <h1
              className={cn(
                "type-headline w-full",
                newsItem.titleAlign === "center" && "text-center",
                newsItem.titleAlign === "right" && "text-right",
              )}
            >
              {title}
            </h1>
          </header>
          <div className="max-w-2xl mx-auto w-full">
            <PreviewContent
              content={newsItem.content}
              fallbackAlt={title}
            />
          </div>
          {faqs.length > 0 && (
            <div className="max-w-2xl mx-auto w-full">
              <FAQAccordion faqs={faqs} />
            </div>
          )}
        </article>
        </div>
      </div>

      {/* Khối 2b: Sản phẩm liên quan */}
      {relatedProducts.length > 0 && (
        <div id="news-related-products" className="w-full relative">
          <div className={cn(STYLES.sectionContainer, "py-10 md:py-16")}>
          <div className="max-w-4xl mx-auto w-full">
            <div className="flex items-center justify-between gap-4 mb-6">
<h2 className="type-title">Sản phẩm liên quan</h2>
              {relatedProductsEntity &&
                relatedProductsTotal > relatedProducts.length && (
                  <Link
                    href={`/san-pham/${relatedProductsEntity.slug}`}
                    prefetch={false}
                    className="group inline-flex items-center gap-1.5 type-body-sm text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  >
                    Xem tất cả {relatedProductsTotal} sản phẩm
                    <ArrowRightIcon className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                )}
            </div>
            <ul className="grid gap-x-4 gap-y-6 grid-cols-[repeat(auto-fill,minmax(160px,1fr))]">
              {relatedProducts.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </div>
          </div>
        </div>
      )}

      {/* Khối 3: Bài viết liên quan */}
      {relatedNews.length > 0 && (
        <div id="news-related" className="w-full relative">
          <div className={cn(STYLES.sectionContainer, "py-10 md:py-16")}>
          <div className="max-w-3xl mx-auto w-full">
            <h2 className="type-title text-foreground mb-8 text-center md:text-left">
              Bài viết liên quan
            </h2>
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {relatedNews.map((item) => {
                const itemDate = item.createdAt
                  ? new Date(item.createdAt).toLocaleDateString("vi-VN", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })
                  : "";

                return (
                  <li key={item.id}>
                  <Link
                    href={`/tin-tuc/${item.slug}`}
                    className="group flex flex-col gap-3 no-underline"
                  >
                    {primaryImageUrl(item.images) && (
                      <div className="relative w-full aspect-video rounded-lg overflow-hidden border bg-muted">
                        <Image
                          src={primaryImageUrl(item.images)!}
                          alt={item.title}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                          sizes="(max-width: 640px) 100vw, 250px"
                        />
                      </div>
                    )}
                    <div className="flex flex-col gap-1.5">
                      {itemDate && (
                        <time
                          dateTime={item.createdAt}
                          className="type-legal text-muted-foreground/60"
                        >
                          {itemDate}
                        </time>
                      )}
                      <h3 className="type-label text-foreground group-hover:text-foreground/70 transition-colors line-clamp-2">
                        {item.title}
                      </h3>
                    </div>
                  </Link>
                  </li>
                );
              })}
            </ul>
          </div>
          </div>
        </div>
      )}

      {/* Khối 5: Footer bản quyền */}
      <div id="news-detail-footer" className="w-full relative">
        <div className={cn(STYLES.sectionContainer, "py-6 md:py-8 lg:py-10")}>
        <footer className={STYLES.footer}>
          <small className="type-caption">&copy; {currentYear} Điện máy ELC.</small>
          <ScrollToTop className="flex items-center gap-2 cursor-pointer hover:text-foreground transition-colors">
            <small className="type-caption">Quay lại đầu trang</small>
          </ScrollToTop>
        </footer>
        </div>
      </div>

      {/* Khối 6: Breadcrumbs */}
      <div id="news-detail-breadcrumbs" className="w-full relative">
        <div className={cn(STYLES.sectionContainer, "py-1")}>
        <div className="w-full">
          <Breadcrumbs
            items={[
              { label: "Tin tức", href: "/tin-tuc" },
              { label: title, active: true },
            ]}
          />
        </div>
        </div>
      </div>
    </main>
  );
}
