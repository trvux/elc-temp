import type { APIRequestContext } from "@playwright/test";

export type Route = { name: string; path: string; dynamic?: boolean };

/** Route không cần dữ liệu từ Go API. */
export const STATIC_ROUTES: Route[] = [
  { name: "login", path: "/login" },
  { name: "login-verify", path: "/login/verify" },
  { name: "magic-link", path: "/magic-link" },
  { name: "form", path: "/form" },
];

/** Route cần dữ liệu (danh sách + trang chi tiết). */
export const LIST_ROUTES: Route[] = [
  { name: "home", path: "/", dynamic: true },
  { name: "san-pham", path: "/san-pham", dynamic: true },
  { name: "dich-vu", path: "/dich-vu", dynamic: true },
  { name: "du-an", path: "/du-an", dynamic: true },
  { name: "tin-tuc", path: "/tin-tuc", dynamic: true },
  { name: "thong-tin", path: "/thong-tin", dynamic: true },
];

/** Tiền tố chi tiết cần một slug thật lấy từ sitemap. */
const DETAIL_PREFIXES = ["san-pham", "dich-vu", "du-an", "tin-tuc", "thong-tin"];

/** Lấy 1 đường dẫn thật cho mỗi tiền tố từ /sitemap.xml (và sitemap con). Trả [] nếu không đọc được. */
export async function discoverDetailRoutes(request: APIRequestContext): Promise<Route[]> {
  const urls = new Set<string>();
  try {
    const index = await request.get("/sitemap.xml", { timeout: 30_000 });
    if (!index.ok()) return [];
    const locs = [...(await index.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    for (const loc of locs) {
      const u = new URL(loc);
      if (u.pathname.endsWith(".xml")) {
        const sub = await request.get(u.pathname, { timeout: 30_000 });
        if (sub.ok()) {
          for (const m of (await sub.text()).matchAll(/<loc>([^<]+)<\/loc>/g)) urls.add(new URL(m[1]).pathname);
        }
      } else {
        urls.add(u.pathname);
      }
    }
  } catch {
    return [];
  }
  const out: Route[] = [];
  for (const prefix of DETAIL_PREFIXES) {
    const hit = [...urls].find((p) => p.startsWith(`/${prefix}/`) && p.split("/").length === 3);
    if (hit) out.push({ name: `${prefix}-chi-tiet`, path: hit, dynamic: true });
  }
  // Danh mục / thương hiệu: đường dẫn một đoạn không thuộc tiền tố đã biết.
  const single = [...urls].find((p) => /^\/[^/]+$/.test(p) && !DETAIL_PREFIXES.includes(p.slice(1)));
  if (single) out.push({ name: "slug-goc", path: single, dynamic: true });
  return out;
}
