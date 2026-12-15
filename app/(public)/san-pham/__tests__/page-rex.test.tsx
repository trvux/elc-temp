import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";

// elc-temp#115: hub /san-pham theo giao diện mới (mặc định), cookie public_ui=old về bản cũ. SEO giữ nguyên.
let cookieValue: string | undefined;
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (k: string) => (k === "public_ui" && cookieValue ? { value: cookieValue } : undefined) }) }));
vi.mock("next/image", () => ({ default: (p: { src: string; alt?: string }) => <img alt={p.alt ?? ""} src={p.src} /> }));
vi.mock("@/modules/catalog/presentation/components/public/ProductListModule", () => ({ ProductListModule: () => null }));
vi.mock("@/modules/catalog/presentation/actions", () => ({
  getCatalogPageAction: async () => ({ data: { metaTitle: "Tiêu đề hub", metaDescription: "Mô tả hub", content: null } }),
  getProductsAction: async () => ({ data: [{ id: "p1", name: "Daikin FTKB25", slug: "daikin-ftkb25", images: [], displayPrice: 9500000, variants: [] }], totalCount: 1, error: null }),
}));
vi.mock("@/modules/category/presentation/actions", () => ({
  getCategoriesAction: async () => ({ data: [{ id: "c1", name: "Máy lạnh treo tường", slug: "may-lanh-treo-tuong", orderIndex: 0, group: { id: "g1", name: "Máy lạnh", slug: "may-lanh", orderIndex: 0 } }] }),
}));
vi.mock("@/shared/components/organisms/layout/user/category-sections-grid", () => ({ CategorySectionsGrid: () => <div data-grid="old" /> }));
vi.mock("@/shared/components/organisms/layout/user/breadcrumbs", () => ({ Breadcrumbs: () => null }));
vi.mock("@/shared/components/organisms/layout/user/recently-viewed-section", () => ({ RecentlyViewedSection: () => null }));
vi.mock("@/shared/components/organisms/layout/user/scroll-to-top", () => ({ ScrollToTop: () => null }));

import ProductsPage from "../page";

const sp = (o: Record<string, string | undefined>) => ({ searchParams: Promise.resolve(o) });
beforeEach(() => { cookieValue = undefined; });

describe("/san-pham: giao diện mới", () => {
  it("mặc định dùng giao diện mới: surface marketing, danh mục là h2, sản phẩm liên kết đúng, không lưới cũ", async () => {
    const html = renderToStaticMarkup((await ProductsPage(sp({}))) as ReactElement);
    expect(html).toContain('data-surface="marketing"');
    expect(html).not.toContain('data-grid="old"');
    expect(html).toContain('href="/san-pham/daikin-ftkb25"');
    expect(html).toContain('href="/san-pham/may-lanh-treo-tuong"');
  });
  it("giữ JSON-LD CollectionPage trỏ tới từng danh mục (SEO không đổi)", async () => {
    const html = renderToStaticMarkup((await ProductsPage(sp({}))) as ReactElement);
    expect(html).toContain("CollectionPage");
    expect(html).toContain("/san-pham/may-lanh-treo-tuong");
  });
  it("cookie public_ui=old: trả về lưới cũ", async () => {
    cookieValue = "old";
    const html = renderToStaticMarkup((await ProductsPage(sp({}))) as ReactElement);
    expect(html).toContain('data-grid="old"');
    expect(html).not.toContain('data-surface="marketing"');
  });
});
