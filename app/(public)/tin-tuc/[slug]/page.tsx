import type { Metadata } from "next";
import { getNewsBySlugAction } from "@/modules/news/presentation/actions";
import { Rebuilding } from "@/shared/components/rebuilding";
import { primaryImageUrl } from "@/shared/lib/image-asset";
import { unwrapActionResult } from "@/shared/lib/action-result";
import { getExcerptFromContent } from "@/shared/lib/rich-text";
import { BASE_URL, SEOSchema, toJsonLdHtml } from "@/shared/lib/seo-schema";
import { getFAQsAction } from "@/modules/faq";
import { notFound } from "next/navigation";

// Design System / Style Constants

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


export default async function NewsDetailPage({ params }: PageProps) {
  const { slug } = await params;

  const newsItem = await getNewsBySlugAction(slug).then(unwrapActionResult);
  if (!newsItem || !newsItem.isPublished) {
    notFound();
  }

  // FAQ rows for this article. Each answer is the paragraph already shown under
  // the matching question heading, so the FAQPage markup mirrors visible text.
  const { data: faqs } = await getFAQsAction("news", newsItem.id);
  const faqSchema = faqs.length > 0 ? SEOSchema.getFAQPage(faqs) : null;

  const title = newsItem.title || "Tin tức";
  const articleSchema = SEOSchema.getArticle({
    title,
    slug,
    description:
      newsItem.metaDescription || newsItem.excerpt || getExcerptFromContent(newsItem.content, undefined),
    images: newsItem.images,
    datePublished: newsItem.createdAt,
    dateModified: newsItem.updatedAt,
  });

  return (
    <main>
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
      <Rebuilding name={title} />
    </main>
  );
}
