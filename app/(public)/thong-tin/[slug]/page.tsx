import type { Metadata } from "next";
import { getBranchBySlugAction } from "@/modules/branch/presentation/actions";
import { notFound } from "next/navigation";
import { Rebuilding } from "@/shared/components/rebuilding";
import { getPublicLayoutData } from "@/modules/settings";
import { primaryImageUrl } from "@/shared/lib/image-asset";
import { excerptFromRichText } from "@/shared/lib/rich-text";
import { unwrapActionResult } from "@/shared/lib/action-result";
import { BASE_URL, SEOSchema, toJsonLdHtml } from "@/shared/lib/seo-schema";

// Helper to control Google Maps zoom level
// Design System / Style Constants
interface Props {
  params: Promise<{ slug: string }>;
}

// Lighter than getBranchData below (which also fetches getPublicLayoutData
// for the header/footer) — generateMetadata only needs the branch itself.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const branch = await getBranchBySlugAction(slug).then(unwrapActionResult);
  if (!branch || !branch.isPublished) return {};

  const title = branch.metaTitle || `${branch.name} | Điện máy ELC`;
  const description =
    branch.metaDescription || excerptFromRichText(branch.description) || branch.address;
  const image = primaryImageUrl(branch.images);
  const pageUrl = `${BASE_URL}/thong-tin/${slug}`;

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      type: "website",
      title,
      description,
      url: pageUrl,
      images: image ? [{ url: image }] : undefined,
    },
  };
}

async function getBranchData(slug: string) {
  const branch = await getBranchBySlugAction(slug).then(unwrapActionResult);
  const currentYear = new Date().getFullYear();
  const { contacts, branches } = await getPublicLayoutData();
  return {
    branch,
    branches,
    contacts,
    currentYear,
  };
}

export default async function BranchDetail({ params }: Props) {
  const { slug } = await params;
  const { branch } = await getBranchData(slug);

  if (!branch || !branch.isPublished) {
    notFound();
  }

  // Organization schema (every page, via layout) already links to this
  // branch as subOrganization[{"@id": ".../thong-tin/<slug>#localbusiness"}]
  // — but SEOSchema.getLocalBusiness(), which is the ONLY place that @id
  // is meant to be declared as an actual LocalBusiness object, had zero
  // call sites anywhere in the repo. Every branch page shipped with a
  // dangling schema reference: Google could see the pointer but never the
  // entity it pointed to. Wiring it here is what makes those references
  // resolve to something real.
  const localBusinessSchema = SEOSchema.getLocalBusiness({
    name: branch.name,
    slug: branch.slug,
    phone: branch.phone,
    email: branch.email,
    address: branch.address,
    images: branch.images,
    mapsUrl: branch.mapsUrl,
  });

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLdHtml({ "@context": "https://schema.org", ...localBusinessSchema }) }}
      />
      <Rebuilding name={branch.name} />
    </main>
  );
}
