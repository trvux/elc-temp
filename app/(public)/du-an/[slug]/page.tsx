import type {Metadata} from "next";
import {ResolvedProjectEntity, resolveProjectPathFromDb} from "@/modules/project/presentation/resolveProjectPath";
import {ProjectWithCategory} from "@/modules/project/domain/types";
import {provinceLabel} from "@/modules/project/domain/provinces";
import {BASE_URL, SEOSchema, toJsonLdHtml} from "@/shared/lib/seo-schema";
import {excerptFromRichText} from "@/shared/lib/rich-text";
import {primaryImageUrl} from "@/shared/lib/image-asset";
import {notFound} from "next/navigation";
import {Rebuilding} from "@/shared/components/rebuilding";

// Generate static parameters for high performance static pre-rendering

const SITE_NAME = "Điện máy ELC";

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
}: ProjectDetailPageProps) {
  const { slug } = await params;

  // Resolve the slug via the database slug registry
  const entity = await resolveProjectPathFromDb(slug);

  if (!entity) {
    notFound();
  }

  // Branch depending on entity type
  if (entity.type === "project_type") {
    return <Rebuilding name={entity.data.name} />;
  }

  if (entity.type === "project") {
    return <ProjectDetailView project={entity.data} />;
  }

  notFound();
}

// Sub-component to render the Project Detail page view
function ProjectDetailView({
  project,
}: {
  project: ProjectWithCategory;
}) {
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

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", "@graph": [projectSchema, webPageSchema] }) }}
      />
      <Rebuilding name={project.title} />
    </main>
  );
}
