import type { Metadata } from "next";
import { cookies } from "next/headers";
import { BranchList } from "@/modules/branch";
import { getBranchesAction } from "@/modules/branch/presentation/actions";
import { getPagesAction } from "@/modules/page/presentation/actions";
import { ScrollToTop } from "@/shared/components/organisms/layout/user/scroll-to-top";
import { PageHero } from "@/shared/components/organisms/sections/page-hero";
import { sortByOrderIndex } from "@/shared/lib/helpers";
import { cn } from "@/shared/lib/utils";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { ScrollToActiveBranch } from "./ScrollToActiveBranch";
import { unwrapActionResult } from "@/shared/lib/action-result";
import { BASE_URL } from "@/shared/lib/seo-schema";
import { PUBLIC_UI_COOKIE, isPublicUiNew } from "@/shared/lib/admin-ui";
import { InfoHubRex } from "@/shared/components/rex/article/info-hub-rex";
import { primaryImageUrl } from "@/shared/lib/image-asset";

export const metadata: Metadata = {
  title: "Thông tin liên hệ & chi nhánh | Điện máy ELC",
  description:
    "Địa chỉ văn phòng, showroom, kho bãi kỹ thuật của Điện máy ELC — thông tin liên hệ, bản đồ và giờ làm việc từng chi nhánh.",
  alternates: { canonical: `${BASE_URL}/thong-tin` },
};

const STYLES = {
  // The old GridSection component (dashed-line + diamond dividers between
  // sections) was removed entirely (2026-09-24) — sections are now
  // separated by plain spacing only. Every section below is a plain div
  // pair sharing this container class, plus its own py-* override.
  sectionContainer: cn(
    "mx-auto h-full w-full max-w-350 min-[112.5rem]:max-w-384 px-4 md:px-6 lg:px-12 relative",
  ),
  header: cn(
    "flex flex-col gap-6 max-w-2xl w-full mx-auto items-center text-center",
  ),
  title: cn(),
  description: cn(),
  list: cn(
    "flex flex-col justify-center gap-4 min-h-50 animate-fade-in-up max-w-3xl w-full mx-auto",
  ),
  item: cn("border-b border-border last:border-b-0"),
  article: cn(
    "group flex flex-col gap-6 no-underline transition-all duration-300 p-6",
  ),
  articleHeader: cn("flex justify-between items-start gap-4"),

  articleIcon: cn(
    "w-5 h-5 shrink-0 text-muted-foreground/40 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all",
  ),
  footer: cn(
    "flex flex-col md:flex-row justify-between items-center gap-8 text-muted-foreground w-full",
  ),
  scrollToTop: cn(
    "flex items-center gap-2 cursor-pointer hover:text-foreground transition-colors",
  ),
};

async function getCachedInformationData() {
  const allPages = await getPagesAction()
    .then(unwrapActionResult)
    .then((pages) => pages.filter((p) => p.isPublished));
  const allBranches = await getBranchesAction({ isPublished: true }).then(unwrapActionResult);
  const currentYear = new Date().getFullYear();

  return {
    allPages: sortByOrderIndex(allPages ?? []),
    allBranches: sortByOrderIndex(allBranches ?? []),
    currentYear,
  };
}

export default async function InformationHub({
  params,
}: {
  params?: Promise<{ slug?: string }>;
}) {
  const resolvedParams = params ? await params : undefined;
  const slug = resolvedParams?.slug;

  const { allPages, allBranches, currentYear } =
    await getCachedInformationData();

  const useRex = isPublicUiNew((await cookies()).get(PUBLIC_UI_COOKIE)?.value);
  if (useRex) {
    return (
      <main className="p-1.5">
        <ScrollToActiveBranch slug={slug} />
        <InfoHubRex
          pages={allPages.map((p) => ({ id: p.id, href: `/${p.slug}`, label: p.title }))}
          branches={allBranches.map((b) => {
            const image = primaryImageUrl(b.images);
            return {
              id: b.id,
              slug: b.slug,
              name: b.name,
              address: b.address || undefined,
              phone: b.phone || undefined,
              image: image ? { src: image, alt: b.name } : undefined,
            };
          })}
        />
      </main>
    );
  }

  return (
    <main className="w-full bg-background min-h-screen">
      <ScrollToActiveBranch slug={slug} />
      {/* Section 1: Thong tin ve ELC */}
      <div id="info-section" className="w-full relative">
        <div className={cn(STYLES.sectionContainer, "py-12 md:py-16 lg:py-20 flex flex-col gap-12")}>
          <PageHero
            title="Thông tin về ELC"
            description="Các chính sách thương mại và dịch vụ công ty cam kết luôn luôn theo đuổi cam kết thực hiện"
          />

          {allPages.length === 0 ? (
            <div className="text-center py-10 min-h-50 flex items-center justify-center border border-dashed rounded-lg bg-background/50 backdrop-blur-sm">
              <p className="type-body text-muted-foreground">
                Chưa có thông tin nào được cập nhật.
              </p>
            </div>
          ) : (
            <section aria-labelledby="policies-heading" className="flex flex-col gap-8">
              <h2 id="policies-heading" className="type-title text-center">
                Giới thiệu và chính sách
              </h2>
              <ul className={STYLES.list}>
                {allPages.map((page) => (
                  <li key={page.id} className={STYLES.item}>
                    <Link
                      href={`/${page.slug}`}
                      className={STYLES.article}
                      prefetch={false}
                    >
                      <div className={STYLES.articleHeader}>
                        <span className="type-heading">{page.title}</span>
                        <ArrowUpRight className={STYLES.articleIcon} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {/* Section 2: Co so ha tang cua ELC */}
      <section id="branches-section" aria-labelledby="branches-heading" className="w-full relative">
        <div className={cn(STYLES.sectionContainer, "py-12 md:py-16 lg:py-20 flex flex-col gap-12")}>
          <header className={STYLES.header}>
            <h2 id="branches-heading" className="type-title">Cơ sở hạ tầng</h2>
            <p className="type-body text-muted-foreground">
              Hệ thống không gian trưng bày và trạm dịch vụ của ELC được mở rộng
              trên toàn quốc với triết lý kiến tạo giá trị đồng nhất
            </p>
          </header>

          <BranchList branches={allBranches} />
        </div>
      </section>

      {/* Footer Section */}
      <div id="info-footer" className="w-full relative">
        <div className={cn(STYLES.sectionContainer, "py-8")}>
          <footer className={STYLES.footer}>
            <small className="type-caption">&copy; {currentYear} Điện máy ELC.</small>
            <ScrollToTop className={STYLES.scrollToTop}>
              <small className="type-caption">Quay lại đầu trang</small>
            </ScrollToTop>
          </footer>
        </div>
      </div>
    </main>
  );
}
