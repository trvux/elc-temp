import { NextResponse } from "next/server";
import { toSitemapLastmod } from "@/shared/lib/sitemap-lastmod";
import { BASE_URL } from "@/shared/lib/seo-schema";

// Trang cố định của sitemap "pages". llms.txt nằm đây để bot thấy được nó qua sitemap.
export const PAGES_FIXED_ROUTES = ["", "/san-pham", "/dich-vu", "/du-an", "/tin-tuc", "/thong-tin", "/llms.txt", "/llms-full.txt"];

export type SitemapGroup = "pages" | "products" | "categories" | "posts";

interface Entry {
  path: string;
  group: SitemapGroup;
  last_mod?: string;
}

/**
 * One sitemap file, built from the Go API's URL ledger (GET /sitemap), which
 * also leaves out what is served noindex. Throws rather than serve a
 * sitemap that is empty only because the API failed.
 */
export async function sitemapResponse(group: SitemapGroup, fixedRoutes: string[] = []) {
  const res = await fetch(`${process.env.GO_API_URL}/sitemap`, { cache: "no-store" });
  if (!res.ok) throw new Error(`sitemap: API answered ${res.status}`);
  const { items } = (await res.json()) as { items: Entry[] };
  if (!items?.length) throw new Error("sitemap: API returned no entries");

  const routes = [
    ...fixedRoutes.map((path) => ({ path, last_mod: undefined as string | undefined })),
    ...items.filter((e) => e.group === group),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes
    .map(({ path, last_mod }) => {
      const lastmod = toSitemapLastmod(last_mod);
      return `
  <url>
    <loc>${BASE_URL}${path}</loc>${lastmod ? `
    <lastmod>${lastmod}</lastmod>` : ""}
  </url>`;
    })
    .join("")}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
