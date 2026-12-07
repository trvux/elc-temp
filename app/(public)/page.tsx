import type { Metadata } from "next";


import { Rebuilding } from "@/shared/components/rebuilding";
import { HOME_FAQS } from "@/shared/lib/home-content";
import { BASE_URL, SEOSchema, toJsonLdHtml } from "@/shared/lib/seo-schema";

// Brand + contractor positioning only (RFC §2, §5): the homepage owns "Điện máy
// ELC" and "nhà thầu thi công điều hòa & thông gió". Product intents ("máy lạnh",
// "máy lạnh daikin 2hp") stay with /san-pham/*, services with /dich-vu/*.
// Keyword Planner (2026-11-21): brand terms are
// below the reporting floor ("điện máy elc" 0, "công ty elc" 40; bare "elc" is
// polluted by a stock ticker), "nhà thầu cơ điện" 4.400 is M&E in general and
// not ELC's scope, "thi công hệ thống thông gió" 210 and "hệ thống hvac là gì" 320
// are the closest real demand, so the title leads with brand + "nhà thầu thi
// công điều hòa & thông gió" and the HVAC definition lives in the FAQ.
const TITLE = "Điện Máy ELC - Nhà Thầu Thi Công Điều Hòa & Thông Gió HVAC";
const DESCRIPTION =
  "Điện máy ELC: nhà thầu EPC khảo sát, thiết kế, cung ứng và thi công điều hòa VRV/VRF, multi, cấp khí tươi thu hồi nhiệt cho biệt thự, văn phòng, nhà hàng tại TP.HCM.";

// Every other page in the app sets its own alternates.canonical — the
// homepage was the one exception (root layout.tsx's metadata has none),
// so it had no canonical tag at all.
// openGraph/twitter replace (not merge with) the layout's objects, so url,
// siteName, locale, type and card are repeated here on purpose.
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: BASE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: BASE_URL,
    siteName: "Điện máy ELC",
    locale: "vi_VN",
    type: "website",
    // Setting openGraph here replaces the layout's object, which drops the
    // file-convention app/opengraph-image.png, so the image is repeated here.
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Điện máy ELC" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/opengraph-image.png"],
  },
};

export default function Home() {
  return (
    <main>
      <Rebuilding name="Trang chủ" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: toJsonLdHtml({ "@context": "https://schema.org", ...SEOSchema.getFAQPage(HOME_FAQS) }),
        }}
      />
    </main>
  );
}
