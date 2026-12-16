import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PAGES_FIXED_ROUTES, sitemapResponse } from "@/shared/lib/sitemap";

const items = [
  { path: "/tin-tuc/a", group: "posts", last_mod: "2026-01-02T03:04:05.123456+07:00" },
  { path: "/b", group: "pages" },
];

function api(body: unknown, status = 200) {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json(body, { status })));
}

beforeEach(() => vi.stubEnv("GO_API_URL", "http://go"));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("sitemapResponse", () => {
  it("lists only its group, with lastmod", async () => {
    api({ items });
    const xml = await (await sitemapResponse("posts")).text();
    expect(xml).toContain("/tin-tuc/a</loc>");
    expect(xml).toContain("<lastmod>2026-01-01T20:04:05.123Z</lastmod>");
    expect(xml).not.toContain("/b</loc>");
  });

  it("puts the fixed pages first and omits an unknown lastmod", async () => {
    api({ items });
    const xml = await (await sitemapResponse("pages", ["", "/san-pham"])).text();
    expect(xml.match(/<loc>/g)).toHaveLength(3);
    expect(xml).not.toContain("<lastmod>");
    expect(xml.indexOf("/san-pham</loc>")).toBeLessThan(xml.indexOf("/b</loc>"));
  });

  // Never hand Google an empty sitemap because the API had a bad moment.
  it("throws when the API fails", async () => {
    api({ message: "boom" }, 500);
    await expect(sitemapResponse("posts")).rejects.toThrow();
  });

  it("throws when the API returns nothing", async () => {
    api({ items: [] });
    await expect(sitemapResponse("pages", [""])).rejects.toThrow();
  });

  it("lists llms.txt and llms-full.txt in the pages sitemap", async () => {
    api({ items });
    const xml = await (await sitemapResponse("pages", PAGES_FIXED_ROUTES)).text();
    expect(xml).toContain("/llms.txt</loc>");
    expect(xml).toContain("/llms-full.txt</loc>");
  });
});
