import type {Metadata} from "next";
import {TrackView} from "@/modules/event";
import {ProjectLeadFloatingBar} from "@/modules/inquiry/presentation/components/ProjectLeadFloatingBar";
import {getAdjacentProjectsAction} from "@/modules/project/presentation/actions";
import {ResolvedProjectEntity, resolveProjectPathFromDb} from "@/modules/project/presentation/resolveProjectPath";
import {ProjectWithCategory} from "@/modules/project/domain/types";
import {provinceLabel} from "@/modules/project/domain/provinces";
import {ProjectFactsBlock} from "@/modules/project/presentation/components/public/ProjectFactsBlock";
import {ProjectListModule} from "@/modules/project/presentation/components/public/ProjectListModule";
import {RelatedProjects} from "@/modules/project/presentation/components/public/RelatedProjects";
import {Breadcrumbs} from "@/shared/components/organisms/layout/user/breadcrumbs";
import {DetailPager} from "@/shared/components/organisms/layout/user/detail-pager";
import {PreviewContent} from "@/shared/components/organisms/layout/user/preview-content";
import {ScrollToTop} from "@/shared/components/organisms/layout/user/scroll-to-top";
import {ShareButton} from "@/shared/components/organisms/layout/user/share-button";
import {AspectRatio} from "@/shared/components/ui/aspect-ratio";
import {Badge} from "@/shared/components/ui/badge";
import {BASE_URL, SEOSchema, toJsonLdHtml} from "@/shared/lib/seo-schema";
import {excerptFromRichText} from "@/shared/lib/rich-text";
import {primaryImageUrl} from "@/shared/lib/image-asset";
import {cn} from "@/shared/lib/utils";
import {Sparkle} from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import {notFound} from "next/navigation";
import {cookies} from "next/headers";
import {PUBLIC_UI_COOKIE, isPublicUiNew} from "@/shared/lib/admin-ui";
import {ProjectDetailRex} from "@/shared/components/rex/project/project-detail-rex";
import {Breadcrumbs as BreadcrumbsRex} from "@/shared/components/rex/blocks/breadcrumbs";
import {Prose} from "@/shared/components/rex/blocks/prose";
import {ShareButton as ShareButtonRex} from "@/shared/components/rex/blocks/share-button";
import {buildFactRows, hasTypedFacts} from "@/modules/project/domain/facts-display";

// Generate static parameters for high performance static pre-rendering

const SITE_NAME = "Điện máy ELC";

// The old GridSection component (dashed-line + diamond dividers between
// sections) was removed entirely (2026-09-24) — sections are now separated
// by plain spacing only. Every section below is a plain div pair sharing
// this container class, plus its own py-* override.
const SECTION_CONTAINER =
  "mx-auto h-full w-full max-w-350 min-[112.5rem]:max-w-384 px-4 md:px-6 lg:px-12 relative";

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function metadataForEntity(entity: ResolvedProjectEntity, slug: string): Metadata {
  if (!entity) return {};

  const pageUrl = `${BASE_URL}/du-an/${slug}`;
  const alternates = { canonical: pageUrl };

  if (entity.type === "project_type") {
    const projectType = entity.data;
    const title = projectType.metaTitle || `Dự án ${projectType.name} | ${SITE_NAME}`;
    // ProjectType has no body-copy field to excerpt from (unlike Project),
    // so the fallback is a template sentence built from its name.
    const description =
      projectType.metaDescription ||
      `Các công trình thi công hệ thống điều hòa, khí tươi tại phân khúc ${projectType.name} do ${SITE_NAME} thực hiện.`;
    const image = projectType.image || undefined;
    return {
      title,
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

  const project = entity.data;
  const title = project.metaTitle || `${project.title} | ${SITE_NAME}`;
  const description = project.metaDescription || excerptFromRichText(project.description);
  const image = primaryImageUrl(project.images);
  return {
    title,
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

export async function generateMetadata({ params }: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const entity = await resolveProjectPathFromDb(slug);
  return metadataForEntity(entity, slug);
}

export default async function ProjectDetailPage({
  params,
  searchParams,
}: ProjectDetailPageProps) {
  const { slug } = await params;
  // Giao diện mới (elc-temp#115): mặc định cho mọi khách; cookie public_ui=old về trang cũ.
  const rex = isPublicUiNew((await cookies()).get(PUBLIC_UI_COOKIE)?.value);

  // Resolve the slug via the database slug registry
  const entity = await resolveProjectPathFromDb(slug);

  if (!entity) {
    notFound();
  }

  // Branch depending on entity type
  if (entity.type === "project_type") {
    const resolvedSearchParams = await searchParams;
    return (
      <ProjectListModule
        projectType={entity.data}
        searchParams={resolvedSearchParams}
        rex={rex}
      />
    );
  }

  if (entity.type === "project") {
    return <ProjectDetailView project={entity.data} rex={rex} />;
  }

  notFound();
}

// Sub-component to render the Project Detail page view
async function ProjectDetailView({
  project,
  rex,
}: {
  project: ProjectWithCategory;
  rex: boolean;
}) {
  const images = project.images || [];
  const displayCategory =
    project.categories?.[0]?.name || project.projectType?.name || "Dự án";

  const currentYear = new Date().getFullYear();
  const { data: { prev, next } } = await getAdjacentProjectsAction(project.id, project.projectTypeId);

  const projectSchema = SEOSchema.getProject({
    title: project.title,
    slug: project.slug,
    description: excerptFromRichText(project.description),
    images: project.images,
    province: project.facts.province ? provinceLabel(project.facts.province) : undefined,
    serviceTypes: (project.services ?? []).map((s) => s.title),
    brands: project.facts.brands,
  });
  const webPageSchema = SEOSchema.getProjectWebPage({
    slug: project.slug,
    title: project.title,
    dateModified: project.updatedAt,
  });

  const breadcrumbItems = [
    { label: "Dự án", href: "/du-an" },
    ...(project.projectType
      ? [
          {
            label: project.projectType.name,
            href: project.projectType.slug
              ? `/du-an/${project.projectType.slug}`
              : undefined,
          },
        ]
      : []),
    { label: project.title, active: true },
  ];

  if (rex) {
    const facts = hasTypedFacts(project.facts) ? buildFactRows(project) : [];
    return (
      <ProjectDetailRex
        title={project.title}
        titleAlign={project.titleAlign}
        categoryLabel={displayCategory}
        images={images}
        facts={facts}
        body={<Prose content={project.description} fallbackAlt={project.title} />}
        prev={prev ? { title: prev.title, href: `/du-an/${prev.slug}` } : null}
        next={next ? { title: next.title, href: `/du-an/${next.slug}` } : null}
        share={<ShareButtonRex url={`${BASE_URL}/du-an/${project.slug}`} title={project.title} />}
        related={<RelatedProjects projectTypeId={project.projectTypeId} currentProjectId={project.id} rex />}
        breadcrumbs={<BreadcrumbsRex items={breadcrumbItems} />}
      >
        <TrackView entityType="project" entityId={project.id} entityName={project.title} />
        <ProjectLeadFloatingBar projectId={project.id} entityName={project.title} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", "@graph": [projectSchema, webPageSchema] }) }}
        />
      </ProjectDetailRex>
    );
  }

  return (
    <main className="w-full bg-background min-h-screen flex flex-col">
      <TrackView entityType="project" entityId={project.id} entityName={project.title} />
      <ProjectLeadFloatingBar projectId={project.id} entityName={project.title} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", "@graph": [projectSchema, webPageSchema] }) }}
      />
      {/* ===== KHỐI 1: NỘI DUNG BÀI VIẾT ===== */}
      <div id="project-detail-content" className="w-full relative">
        <div className={cn(SECTION_CONTAINER, "py-6 md:py-8 lg:py-10")}>
        {/* Body copy stays at max-w-2xl (672px, closest Tailwind step to
            Linear's measured 624px blog column) for readability, but the
            header block (title/badge/cover image) and article are allowed
            to widen fluidly — matching Linear's own h1, which is NOT
            stepped: width = min(900px, 100% - 3rem) at every viewport from
            500px to 1920px (dense sweep, ~20 widths), never jumping the way
            a sm:/md:/lg: breakpoint would. A single max-w-[Nrem] (no
            breakpoint variants) reproduces that fluid-then-capped curve
            here, since this wrapper already sits inside sectionContainer's
            own padding, so "100%" is already viewport-relative.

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
        <article className="max-w-[56.25rem] mx-auto flex flex-col gap-6 animate-fade-in-up">
          <header className="flex flex-col gap-6">
          {/* Title */}
          <h1
            className={cn(
              "type-headline",
              project.titleAlign === "center" && "text-center",
              project.titleAlign === "right" && "text-right",
            )}
          >
            {project.title}
          </h1>

          {/* Badge */}
          <div className="flex items-center justify-between gap-3">
            <Badge
              variant="outline"
              className="h-8 rounded-md flex items-center gap-1.5 px-3 border-border bg-muted/20"
            >
              <Sparkle className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
              <span className="type-tag text-muted-foreground">
                Danh mục: {displayCategory}
              </span>
            </Badge>
            <ShareButton url={`${BASE_URL}/du-an/${project.slug}`} title={project.title} />
          </div>

          {/* Cover Image */}
          {images[0] && (
            <div className="w-full mt-2 overflow-hidden rounded-sm border border-border/40">
              <AspectRatio ratio={16 / 9}>
                <Image
                  src={images[0].url}
                  alt={images[0].alt || project.title}
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 768px) 100vw, 768px"
                />
              </AspectRatio>
            </div>
          )}

          </header>

          {/* Article content */}
          <div className="mt-4 max-w-2xl mx-auto w-full">
            <ProjectFactsBlock project={project} />
            <PreviewContent
              content={project.description}
              fallbackAlt={project.title}
            />

            {/* Subsequent gallery images */}
            {images.length > 1 && (
              <div className="mt-12 flex flex-col gap-8">
                {images.slice(1).map((img, i) => (
                  <div
                    key={i}
                    className="w-full overflow-hidden rounded-sm border border-border/40"
                  >
                    <AspectRatio ratio={3 / 2}>
                      <Image
                        src={img.url}
                        alt={img.alt || `${project.title} - ảnh ${i + 2}`}
                        fill
                        className="object-contain bg-muted/10"
                        sizes="(max-width: 768px) 100vw, 768px"
                      />
                    </AspectRatio>
                  </div>
                ))}
              </div>
            )}
          </div>
        </article>
        </div>
      </div>

      {/* ===== KHỐI 2: ĐIỀU HƯỚNG DỰ ÁN TRƯỚC / SAU ===== */}
      {(prev || next) && (
        <div id="project-detail-pager" className="w-full relative">
          <div className={cn(SECTION_CONTAINER, "py-6 md:py-8 lg:py-10")}>
            <DetailPager
              prevLabel="Dự án trước"
              nextLabel="Dự án tiếp theo"
              prev={
                prev ? { title: prev.title, href: `/du-an/${prev.slug}` } : null
              }
              next={
                next ? { title: next.title, href: `/du-an/${next.slug}` } : null
              }
            />
          </div>
        </div>
      )}

      {/* ===== KHỐI 3: DỰ ÁN LIÊN QUAN ===== */}
      <div id="project-detail-related" className="w-full relative">
        <div className={cn(SECTION_CONTAINER, "py-6 md:py-8 lg:py-10")}>
          <RelatedProjects
            projectTypeId={project.projectTypeId}
            currentProjectId={project.id}
          />
        </div>
      </div>

      {/* ===== KHỐI 4: FOOTER BẢN QUYỀN ===== */}
      <div id="project-detail-footer" className="w-full relative">
        <div className={cn(SECTION_CONTAINER, "py-6 md:py-8 lg:py-10")}>
          <footer className="w-full flex flex-col md:flex-row justify-between items-center gap-6 text-muted-foreground">
            <small className="type-caption">&copy; {currentYear} Điện máy ELC.</small>
            <ScrollToTop className="flex items-center gap-2 cursor-pointer hover:text-foreground transition-colors">
              <small className="type-caption">Quay lại đầu trang</small>
            </ScrollToTop>
          </footer>
        </div>
      </div>

      {/* ===== KHỐI 5: BREADCRUMBS ===== */}
      <div id="project-detail-breadcrumbs" className="w-full relative">
        <div className={cn(SECTION_CONTAINER, "py-1")}>
          <div className="w-full">
            <Breadcrumbs items={breadcrumbItems} />
          </div>
        </div>
      </div>
    </main>
  );
}
