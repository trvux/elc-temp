import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getPageBySlugAction } from "@/modules/page/presentation/actions";
import { PreviewContent } from "@/shared/components/organisms/layout/user/preview-content";
import { Prose } from "@/shared/components/rex/blocks/prose";
import { ScrollToTop } from "@/shared/components/organisms/layout/user/scroll-to-top";
import { ArrowLeft } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/shared/components/organisms/layout/user/breadcrumbs";
import { unwrapActionResult } from "@/shared/lib/action-result";
import { BASE_URL } from "@/shared/lib/seo-schema";
import { cn } from "@/shared/lib/utils";
import { PUBLIC_UI_COOKIE, isPublicUiNew } from "@/shared/lib/admin-ui";
import { ArticlePage } from "@/shared/components/rex/article/article-page";
import { formatArticleDate } from "@/shared/components/rex/article/format";

// The old GridSection component (dashed-line + diamond dividers between
// sections) was removed entirely (2026-09-24) — sections are now separated
// by plain spacing only. Every section below is a plain div pair sharing
// this container class, plus its own py-* override.
const SECTION_CONTAINER =
  "mx-auto h-full w-full max-w-350 min-[112.5rem]:max-w-384 px-4 md:px-6 lg:px-12 relative";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

async function getCachedPageData(slug: string) {
  return getPageBySlugAction(slug).then(unwrapActionResult);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getCachedPageData(slug);
  if (!page || !page.isPublished) return {};

  const title = page.metaTitle || page.title;
  const description = page.metaDescription || undefined;
  return {
    title: `${title} | Điện máy ELC`,
    description,
    alternates: { canonical: `${BASE_URL}/${slug}` },
    openGraph: { type: "website", title, description, url: `${BASE_URL}/${slug}` },
  };
}

export default async function StaticPage({ params }: PageProps) {
  const { slug } = await params;

  // Fetch current page content using the application layer
  const page = await getCachedPageData(slug);

  if (!page || !page.isPublished) {
    notFound();
  }

  const currentYear = new Date().getFullYear();
  const publishedAt = new Date(page.createdAt || "2026-06-10T00:00:00.000Z");

  if (isPublicUiNew((await cookies()).get(PUBLIC_UI_COOKIE)?.value)) {
    return (
      <main className="p-1.5">
        <ArticlePage
          back={{ href: "/thong-tin", label: "Thông tin" }}
          crumbs={[{ label: "Thông tin", href: "/thong-tin" }, { label: page.title }]}
          title={page.title}
          titleAlign={page.titleAlign}
          dateISO={publishedAt.toISOString()}
          dateLabel={formatArticleDate(publishedAt.toISOString())}
          body={<Prose content={page.content} fallbackAlt={page.title} />}
        />
      </main>
    );
  }

  return (
    <main className="w-full bg-background min-h-screen flex flex-col">
      {/* ===== KHỐI 1: CHI TIẾT TRANG ===== */}
      <div id="static-page-content" className="w-full relative">
        <div className={cn(SECTION_CONTAINER, "py-10 md:py-16")}>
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
        <div className="max-w-[56.25rem] mx-auto w-full flex flex-col gap-6 animate-fade-in-up">
          <div>
            <Link
              href="/thong-tin"
              className="group inline-flex items-center gap-2 type-legal text-muted-foreground hover:text-foreground transition-colors mb-4"
            >
              <ArrowLeft className="w-3 h-3 transition-transform group-hover:-translate-x-0.5" />
              <span>Quay lại danh mục</span>
            </Link>
            <time
              dateTime={publishedAt.toISOString()}
              className="type-caption text-muted-foreground/60 mb-2 block"
            >
              {publishedAt.toLocaleDateString("vi-VN", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </time>
            <h1
              className={cn(
                "type-headline w-full",
                page.titleAlign === "center" && "text-center",
                page.titleAlign === "right" && "text-right",
              )}
            >
              {page.title}
            </h1>
          </div>
          <article className="max-w-2xl mx-auto w-full">
            <PreviewContent
              content={page.content}
              fallbackAlt={page.title}
            />
          </article>
        </div>
        </div>
      </div>

      {/* ===== KHỐI 3: FOOTER BẢN QUYỀN ===== */}
      <div id="static-page-footer" className="w-full relative">
        <div className={cn(SECTION_CONTAINER, "py-6 md:py-8 lg:py-10")}>
          <footer className="w-full flex flex-col md:flex-row justify-between items-center gap-6 text-muted-foreground">
            <small className="type-caption">&copy; {currentYear} Điện máy ELC.</small>
            <ScrollToTop className="flex items-center gap-2 cursor-pointer hover:text-foreground transition-colors">
              <small className="type-caption">Quay lại đầu trang</small>
            </ScrollToTop>
          </footer>
        </div>
      </div>

      {/* ===== KHỐI 4: BREADCRUMBS ===== */}
      <div id="static-page-breadcrumbs" className="w-full relative">
        <div className={cn(SECTION_CONTAINER, "py-1")}>
          <div className="w-full">
            <Breadcrumbs
              items={[
                { label: "Thông tin", href: "/thong-tin" },
                { label: page.title, active: true },
              ]}
            />
          </div>
        </div>
      </div>
    </main>
  );
}
