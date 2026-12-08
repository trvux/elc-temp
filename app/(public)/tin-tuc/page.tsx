import type { Metadata } from "next";
import { getNewsAction } from "@/modules/news/presentation/actions";
import { Rebuilding } from "@/shared/components/rebuilding";
import { primaryImageUrl } from "@/shared/lib/image-asset";
import { unwrapActionResult } from "@/shared/lib/action-result";
import { BASE_URL, toJsonLdHtml } from "@/shared/lib/seo-schema";

export const metadata: Metadata = {
  title: "Tin tức & kiến thức điện lạnh | Điện máy ELC",
  description:
    "Cập nhật kiến thức kỹ thuật, hướng dẫn sử dụng và bảo trì máy lạnh, điều hòa, hệ thống khí tươi từ đội ngũ kỹ sư Điện máy ELC.",
  alternates: { canonical: `${BASE_URL}/tin-tuc` },
};

async function getCachedNewsHubData() {
  const allNews = await getNewsAction({
    isPublished: true,
    sortBy: "created_at",
    sortOrder: "desc",
  }).then(unwrapActionResult);
  const currentYear = new Date().getFullYear();

  return {
    allNews: allNews ?? [],
    currentYear,
  };
}

export default async function NewsHub() {
  const { allNews } = await getCachedNewsHubData();

  if (!allNews || allNews.length === 0) {
    return (
      <main>
        <Rebuilding name="Tin tức" />
      </main>
    );
  }

  // ItemList schema — same gap /dich-vu had before this pass: /san-pham and
  // /du-an already declared one for their listed items, /tin-tuc never did.
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Tin tức",
    description:
      "Cập nhật những giải pháp kỹ thuật mới nhất và các tin tức chuyên sâu từ đội ngũ kỹ sư ELC",
    url: `${BASE_URL}/tin-tuc`,
    numberOfItems: allNews.length,
    itemListElement: allNews.map((news, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      url: `${BASE_URL}/tin-tuc/${news.slug}`,
      name: news.title,
      image: primaryImageUrl(news.images) || undefined,
    })),
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLdHtml(itemListSchema) }}
      />
      <Rebuilding name="Tin tức" />
    </main>
  );
}
