import type { Metadata } from "next";
// Imported by direct path, NOT from "@/modules/service" — see the same
// note in dich-vu/[slug]/page.tsx for why (that barrel's `export *` also
// re-exports the admin ServiceManagement/TiptapEditor chain).
import { getPublishedServicesByLineAction } from "@/modules/service/presentation/actions";
import { Rebuilding } from "@/shared/components/rebuilding";
import { BASE_URL, toJsonLdHtml } from "@/shared/lib/seo-schema";
import { primaryImageUrl } from "@/shared/lib/image-asset";

const HUB_TITLE = "Thi công điều hòa VRV, cấp gió tươi, dịch vụ máy lạnh | ELC";
const HUB_DESCRIPTION =
  "ELC thi công điều hòa trung tâm VRV, cấp gió tươi thu hồi nhiệt, lắp đặt máy lạnh; vệ sinh, sửa chữa, cho thuê, thu cũ đổi mới. Nhắn Zalo để được tư vấn.";

export const metadata: Metadata = {
  title: HUB_TITLE,
  description: HUB_DESCRIPTION,
  alternates: { canonical: `${BASE_URL}/dich-vu` },
};

export default async function ServicesHub() {
  const sections = await getPublishedServicesByLineAction();
  const services = sections.flatMap((section) => section.services);

  if (services.length === 0) {
    return (
      <main>
        <Rebuilding name="Dịch vụ" />
      </main>
    );
  }

  // ItemList in hub order (main business first), so the structured data lists
  // the same services in the same order as the page.
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Dịch vụ điều hòa và thông gió",
    description: HUB_DESCRIPTION,
    url: `${BASE_URL}/dich-vu`,
    numberOfItems: services.length,
    itemListElement: services.map((service, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      url: `${BASE_URL}/dich-vu/${service.slug}`,
      name: service.title,
      image: primaryImageUrl(service.images) || undefined,
    })),
  };

  return (
    <main>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLdHtml(itemListSchema) }}
      />
      <Rebuilding name="Dịch vụ điều hòa và thông gió" />
    </main>
  );
}
