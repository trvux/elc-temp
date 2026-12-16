import { Branch } from "@/modules/branch/domain";
import { primaryImageUrl } from "./image-asset";
import { SERVICE_AREA_GROUPS } from "./service-areas";

export const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://dienmayelc.com.vn";

// One description reused by Organization JSON-LD, llms.txt and the Markdown
// homepage so every machine-readable surface describes the business the same way.
export const ORGANIZATION_DESCRIPTION =
  "Điện máy ELC (Công ty cổ phần giải pháp công nghệ TMDV ELC) là nhà thầu EPC chuyên hệ thống điều hòa không khí (máy lạnh) và thông gió cơ khí (MV&AC) tại TP.HCM và toàn quốc: làm mát, khử ẩm, lọc không khí, trao đổi khí tươi. Thiết kế, cung ứng, thi công.";

// Cách khách gọi và tên kỹ thuật của cùng một thứ. Một nguồn cho llms.txt và
// JSON-LD Organization (knowsAbout) để AI nối "máy lạnh trung tâm" với VRV/VRF.
export const HVAC_TERM_GROUPS = [
  { names: ["Điều hòa trung tâm VRV/VRF", "Máy lạnh trung tâm", "Điều hòa trung tâm", "VRV", "VRF"] },
  { names: ["Hệ thống cấp khí tươi thu hồi nhiệt ERV/HRV", "Thông gió thu hồi nhiệt", "Khí tươi", "ERV", "HRV"] },
] as const;

export const HVAC_KNOWS_ABOUT: string[] = HVAC_TERM_GROUPS.flatMap((g) => [...g.names]);

// sameAs is pure entity disambiguation ("this Brand named X is the same
// entity as the one described at this URL") — NOT an authorized-dealer or
// distributor claim, schema.org has no property for that. Each URL is the
// brand's own real official site (verified 2026-09-30), not a generic
// mention of the brand — Google's own sameAs guidance is explicit that a
// page merely mentioning the entity doesn't qualify.
export const BRAND_SAME_AS: Record<string, string> = {
  "Daikin": "https://www.daikin.com.vn/",
  "LG": "https://www.lg.com/vn/",
  "Menred": "https://www.menred.com/",
  "Acis": "https://acis.com.vn/",
};

// Shared by ProductDetailModule's own Offer and ProductListModule's nested
// per-item Offer (mã 8823-listing-schema) — one source of truth so the two
// never drift on how a stock status string maps to a schema.org availability
// URL.
export const AVAILABILITY_SCHEMA: Record<string, string> = {
  in_stock: "https://schema.org/InStock",
  order_from_supplier: "https://schema.org/PreOrder",
  discontinued: "https://schema.org/Discontinued",
};

// Next.js's own JSON-LD guide (docs/01-app/02-guides/json-ld.mdx) escapes
// "<" before dangerouslySetInnerHTML — admin-entered text (product/category
// name, description, review body...) ending up verbatim in a <script> tag
// could otherwise contain "</script>" and break out of it.
export function toJsonLdHtml(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function parseAddress(addr: string) {
  const parts = addr.split(",").map((s) => s.trim());
  if (parts.length >= 3) {
    return {
      streetAddress: parts.slice(0, parts.length - 2).join(", "),
      addressLocality: parts[parts.length - 2],
      addressRegion: parts[parts.length - 1],
    };
  }
  return {
    streetAddress: addr,
    addressLocality: undefined,
    addressRegion: undefined,
  };
}

function formatPhone(phone: string) {
  const cleaned = phone.replace(/\s+/g, "");
  if (cleaned.startsWith("0") && cleaned.length === 10) {
    return `+84${cleaned.slice(1)}`;
  } else if (!cleaned.startsWith("+") && cleaned.length > 0) {
    return `+${cleaned}`;
  }
  return phone;
}

// Where ELC serves (the provinces and their former names) lives in service-areas.ts so
// the lead form and this markup read the same list; see the comment there.
const SERVICE_AREAS = SERVICE_AREA_GROUPS.map(({ name, alternateName }) => ({
  "@type": "AdministrativeArea" as const,
  name,
  alternateName,
}));

export interface ServiceInput {
  title: string;
  slug: string;
  metaDescription?: string | null;
  // Visible lead paragraph, used when no meta description is set.
  description?: string | null;
  // Absolute URL of the hero image plus its alt/caption (ImageObject).
  image?: { url: string; alt?: string | null; caption?: string | null } | null;
}

export interface WebPageInput {
  name: string;
  url: string;
  description?: string | null;
  datePublished?: string | null; // ISO 8601
  dateModified?: string | null; // ISO 8601
  imageUrl?: string | null;
  // @id of the entity this page is about (e.g. its Service).
  aboutId?: string;
}

export interface ProjectInput {
  title: string;
  slug: string;
  description?: string; // excerpt, không phải richtext gốc
  images?: { url: string }[];
  /** Current province name (display form), from the typed facts. */
  province?: string;
  /** Titles of the services (systems) the project delivered. */
  serviceTypes?: string[];
  /** Brands actually installed on this project. */
  brands?: string[];
}

export interface ArticleInput {
  title: string;
  slug: string;
  description?: string;
  images?: { url: string }[];
  datePublished: string; // ISO 8601
  dateModified?: string; // ISO 8601
}

export interface BranchInput {
  name: string;
  slug: string;
  phone?: string | null;
  email?: string | null;
  address: string;
  images?: { url: string }[];
  mapsUrl?: string | null;
}

export const SEOSchema = {
  getOrganization(
    branches?: Branch[],
    contacts?: Array<{ type: string; value: string; isActive: boolean }>,
  ) {
    const sameAsLinks = this.getSameAs(contacts, branches);

    const phoneVal = contacts?.find((c) => c.type === "phone" && c.isActive)?.value || "0789978898";
    const formattedPhone = formatPhone(phoneVal);

    // Real structured location (tỉnh/thành + phường/xã + mã bưu chính) from
    // the branch record itself — set via the cascading combobox in
    // BranchManagement.tsx — instead of guessing locality/region/postcode by
    // splitting a free-text address string on commas.
    const companyBranchCoverage = (branches || [])
      .filter((b) => b.isPublished)
      .map((b) => ({
        "@type": "Place",
        "name": b.name,
        "address": {
          "@type": "PostalAddress",
          "streetAddress": b.address,
          "addressLocality": b.wardName || undefined,
          "addressRegion": b.provinceName || "Thành phố Hồ Chí Minh",
          "postalCode": b.postalCode || undefined,
          "addressCountry": "VN",
        },
      }));

    // Create subOrganization links to all published branch LocalBusiness endpoints
    const subOrganizations = (branches || [])
      .filter((b) => b.isPublished)
      .map((b) => ({
        "@id": `${BASE_URL}/thong-tin/${b.slug}#localbusiness`
      }));

    // The Organization's own top-level address is the Showroom branch's real
    // address (the one customers actually see as "the store") — falls back
    // to the old contacts-string heuristic only if that branch record is
    // somehow missing.
    const showroomBranch = branches?.find((b) => b.slug === "van-phong");
    const mainAddress = contacts?.find((c) => c.type === "address" && c.isActive)?.value || "06 Dương Quảng Hàm, phường An Nhơn, Thành phố Hồ Chí Minh";
    const parsedMainAddress = parseAddress(mainAddress);
    const organizationAddress = showroomBranch
      ? {
          "@type": "PostalAddress",
          "streetAddress": showroomBranch.address,
          "addressLocality": showroomBranch.wardName || "Phường An Nhơn",
          "addressRegion": showroomBranch.provinceName || "Thành phố Hồ Chí Minh",
          "postalCode": showroomBranch.postalCode || undefined,
          "addressCountry": "VN",
        }
      : {
          "@type": "PostalAddress",
          "streetAddress": parsedMainAddress.streetAddress,
          "addressLocality": parsedMainAddress.addressLocality || "Phường An Nhơn",
          "addressRegion": parsedMainAddress.addressRegion || "Thành phố Hồ Chí Minh",
          "addressCountry": "VN",
        };

    return {
      "@type": "Organization",
      "@id": `${BASE_URL}/#organization`,
      "name": "Công ty cổ phần giải pháp công nghệ TMDV ELC",
      "alternateName": ["Điện máy ELC", "ELC"],
      "description": ORGANIZATION_DESCRIPTION,
      "knowsAbout": HVAC_KNOWS_ABOUT,
      "url": BASE_URL,
      "logo": {
        "@type": "ImageObject",
        "url": `${BASE_URL}/icon.svg`,
        "width": 112,
        "height": 112,
      },
      "image": `${BASE_URL}/opengraph-image.png`,
      "address": organizationAddress,
      "contactPoint": {
        "@type": "ContactPoint",
        "telephone": formattedPhone,
        "contactType": "customer service",
        "areaServed": "VN",
        "availableLanguage": ["Vietnamese"]
      },
      "sameAs": sameAsLinks,
      "areaServed": companyBranchCoverage,
      ...(subOrganizations.length > 0 ? { "subOrganization": subOrganizations } : {}),
    };
  },

  getSameAs(
    contacts?: Array<{ type: string; value: string; isActive: boolean }>,
    branches?: Branch[],
  ) {
    const links: string[] = [];

    const fbContact = contacts?.find((c) => c.type === "facebook" && c.isActive);
    if (fbContact?.value) {
      const fbVal = fbContact.value;
      links.push(fbVal.startsWith("http") ? fbVal : `https://www.facebook.com/${fbVal}`);
    } else {
      links.push("https://www.facebook.com/dienmayelc");
    }

    const zaloContact = contacts?.find((c) => c.type === "zalo" && c.isActive);
    if (zaloContact?.value) {
      const zaloVal = zaloContact.value;
      links.push(zaloVal.startsWith("http") ? zaloVal : `https://zalo.me/${zaloVal}`);
    }

    // Google Business Profile — sourced from the Showroom branch's verified
    // Maps listing (the only branch record with a claimed/reviewed GBP
    // entity; its address, 06 Dương Quảng Hàm, matches the live GBP
    // listing checked 2026-09-30 — "tru-so-van-phong" is a different
    // physical address and never actually held this link, that was a
    // data entry mistake fixed in the DB the same day).
    const gbpBranch = branches?.find((b) => b.slug === "van-phong");
    if (gbpBranch?.mapsUrl) {
      links.push(gbpBranch.mapsUrl);
    }

    return links;
  },

  getLocalBusiness(
    branch: BranchInput,
  ) {
    const parsedAddress = parseAddress(branch.address);
    const companyEmail = "elc.jointstock@gmail.com";
    const mapsUrl = branch.mapsUrl;
    // Real regularHours, read directly off the verified GBP listing
    // (business.google.com, checked 2026-09-30) — same 8:00-20:00 every day
    // of the week. GBP's address (06 Dương Quảng Hàm) matches branch
    // "van-phong" (Showroom), not "tru-so-van-phong" — only this branch's
    // GBP entity has been checked, so this stays scoped to it until other
    // branches' hours are confirmed too.
    const isGbpVerifiedBranch = branch.slug === "van-phong";
    return {
      "@type": "HVACBusiness",
      "@id": `${BASE_URL}/thong-tin/${branch.slug}#localbusiness`,
      "name": `Điện máy ELC - ${branch.name}`,
      "image": primaryImageUrl(branch.images) || `${BASE_URL}/opengraph-image.png`,
      "telephone": branch.phone ? formatPhone(branch.phone) : undefined,
      "email": branch.email || companyEmail,
      "address": {
        "@type": "PostalAddress",
        "streetAddress": parsedAddress.streetAddress,
        "addressLocality": parsedAddress.addressLocality,
        "addressRegion": parsedAddress.addressRegion,
        "addressCountry": "VN",
      },
      "url": `${BASE_URL}/thong-tin/${branch.slug}`,
      ...(mapsUrl ? { "hasMap": mapsUrl, "sameAs": [mapsUrl] } : {}),
      ...(isGbpVerifiedBranch ? {
        "openingHoursSpecification": {
          "@type": "OpeningHoursSpecification",
          "dayOfWeek": [
            "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday",
          ],
          "opens": "08:00",
          "closes": "20:00",
        },
      } : {}),
      "branchOf": {
        "@id": `${BASE_URL}/#organization`,
      },
    };
  },

  getWebSite() {
    return {
      "@type": "WebSite",
      "@id": `${BASE_URL}/#website`,
      "url": BASE_URL,
      "name": "Điện máy ELC",
      "publisher": {
        "@id": `${BASE_URL}/#organization`,
      },
    };
  },

  getService(svc: ServiceInput) {
    const url = `${BASE_URL}/dich-vu/${svc.slug}`;
    return {
      "@type": "Service",
      "@id": `${url}#service`,
      "name": svc.title,
      "serviceType": svc.title,
      "description": svc.metaDescription || svc.description || undefined,
      "url": url,
      "mainEntityOfPage": { "@id": `${url}#webpage` },
      "image": svc.image
        ? {
            "@type": "ImageObject",
            "url": svc.image.url,
            "caption": svc.image.caption || undefined,
            "description": svc.image.alt || undefined,
          }
        : undefined,
      "provider": {
        "@id": `${BASE_URL}/#organization`
      },
      "areaServed": SERVICE_AREAS,
    };
  },

  // The page itself, tied to its Service by @id and to the site by WebSite
  // @id. dateModified is what answer engines read for freshness.
  getWebPage(page: WebPageInput) {
    return {
      "@type": "WebPage",
      "@id": `${page.url}#webpage`,
      "url": page.url,
      "name": page.name,
      "description": page.description || undefined,
      "inLanguage": "vi-VN",
      "isPartOf": { "@id": `${BASE_URL}/#website` },
      ...(page.aboutId
        ? { "about": { "@id": page.aboutId }, "mainEntity": { "@id": page.aboutId } }
        : {}),
      "datePublished": page.datePublished || undefined,
      "dateModified": page.dateModified || undefined,
      "primaryImageOfPage": page.imageUrl
        ? { "@type": "ImageObject", "url": page.imageUrl }
        : undefined,
    };
  },

  // FAQPage schema (mã 8823) — classic rich-snippet eligibility for this
  // type is gone (Google restricted it to gov/health sites in 2023), so the
  // real value here is feeding AI answer engines (Google AI Overviews,
  // ChatGPT, Gemini, Perplexity...) a pre-chunked, directly-citable Q&A
  // block. Built from the SAME faqs array the visible accordion renders —
  // one source of truth, two outputs. Caller wraps @context, same
  // convention as getService/getProject.
  getFAQPage(faqs: { question: string; answer: string }[]) {
    return {
      "@type": "FAQPage",
      "mainEntity": faqs.map((faq) => ({
        "@type": "Question",
        "name": faq.question,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.answer,
        },
      })),
    };
  },

  // Project case study. Deliberately NO self-authored Review (a Service
  // reviewing itself is not eligible for rich results, and the author fell back
  // to the client's name = personal data), and areaServed only comes from the
  // typed province — never from the free-text legacy location. Empty fields are
  // omitted, never emitted blank.
  getProject(project: ProjectInput) {
    const serviceTypes = (project.serviceTypes ?? []).filter(Boolean);
    const brands = (project.brands ?? []).filter(Boolean);
    return {
      "@type": "Service",
      "@id": `${BASE_URL}/du-an/${project.slug}#service`,
      "name": project.title,
      "description": project.description || undefined,
      "url": `${BASE_URL}/du-an/${project.slug}`,
      "image": primaryImageUrl(project.images) || undefined,
      "provider": {
        "@id": `${BASE_URL}/#organization`,
      },
      ...(serviceTypes.length > 0 ? { "serviceType": serviceTypes } : {}),
      ...(brands.length > 0 ? { "brand": brands.map((name) => ({ "@type": "Brand", name })) } : {}),
      ...(project.province ? {
        "areaServed": {
          "@type": "AdministrativeArea",
          "name": project.province,
        },
      } : {}),
    };
  },

  // The page node for a project: carries the freshness signal (dateModified)
  // that a Service node cannot, and points at the Service as its main entity.
  getProjectWebPage(page: { slug: string; title: string; dateModified?: string | null }) {
    return {
      "@type": "WebPage",
      "@id": `${BASE_URL}/du-an/${page.slug}#webpage`,
      "url": `${BASE_URL}/du-an/${page.slug}`,
      "name": page.title,
      "dateModified": page.dateModified || undefined,
      "mainEntity": { "@id": `${BASE_URL}/du-an/${page.slug}#service` },
      "isPartOf": { "@id": `${BASE_URL}/#website` },
    };
  },

  // Article schema (Discover/Top Stories eligibility) — Google's Discover
  // guidelines call for Article/NewsArticle/BlogPosting structured data plus
  // a large hero image; without this, Google has no explicit signal that a
  // /tin-tuc page is an article rather than a generic page. "Article" (not
  // "NewsArticle") since this is a company blog, not a registered news
  // publisher — Google's own docs list Article as the umbrella type BlogPosting/
  // NewsArticle both specialize, and it's valid on its own for Discover.
  getArticle(article: ArticleInput) {
    const images = (article.images || []).map((img) => img.url).filter(Boolean);
    return {
      "@type": "Article",
      "@id": `${BASE_URL}/tin-tuc/${article.slug}#article`,
      "headline": article.title,
      "description": article.description || undefined,
      "image": images.length > 0 ? images : undefined,
      "url": `${BASE_URL}/tin-tuc/${article.slug}`,
      "datePublished": article.datePublished,
      "dateModified": article.dateModified || article.datePublished,
      // No per-article byline: Google's Article schema allows the Organization.
      "author": { "@id": `${BASE_URL}/#organization` },
      "publisher": { "@id": `${BASE_URL}/#organization` },
      "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": `${BASE_URL}/tin-tuc/${article.slug}`,
      },
    };
  },

};
