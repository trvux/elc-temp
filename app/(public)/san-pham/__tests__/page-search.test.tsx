import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { ReactElement } from "react";

// elc-temp#63: /san-pham?search=… hiện sản phẩm khớp (dùng lại ProductListModule), noindex.
// Không có ?search= thì vẫn là lưới danh mục như cũ.
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "old" }) }) }));
const listModule = vi.fn((_: unknown) => null);
vi.mock("@/modules/catalog/presentation/components/public/ProductListModule", () => ({ ProductListModule: (p: unknown) => listModule(p) }));
vi.mock("@/modules/catalog/presentation/actions", () => ({
  getCatalogPageAction: async () => ({ data: { metaTitle: "Tiêu đề hub", metaDescription: "Mô tả hub", content: null } }),
  getProductsAction: async () => ({ data: [], totalCount: 0, error: null }),
}));
vi.mock("@/modules/category/presentation/actions", () => ({ getCategoriesAction: async () => ({ data: [] }) }));
vi.mock("@/shared/components/organisms/layout/user/category-sections-grid", () => ({ CategorySectionsGrid: () => <div data-grid="categories" /> }));
vi.mock("@/shared/components/organisms/layout/user/breadcrumbs", () => ({ Breadcrumbs: () => null }));
vi.mock("@/shared/components/organisms/layout/user/recently-viewed-section", () => ({ RecentlyViewedSection: () => null }));
vi.mock("@/shared/components/organisms/layout/user/scroll-to-top", () => ({ ScrollToTop: () => null }));

import ProductsPage, { generateMetadata } from "../page";

const sp = (o: Record<string, string | string[] | undefined>) => ({ searchParams: Promise.resolve(o) });

beforeEach(() => listModule.mockClear());

describe("/san-pham?search= (elc-temp#63)", () => {
  it("có ?search=: dùng ProductListModule với thực thể tìm kiếm và truyền nguyên searchParams", async () => {
    const el = (await ProductsPage(sp({ search: "daikin" }))) as ReactElement<{ entity: { type: string; data: { name: string } }; searchParams: unknown }>;
    expect(el.props.entity.type).toBe("search");
    expect(el.props.entity.data.name).toContain("daikin");
    expect(el.props.searchParams).toEqual({ search: "daikin" });
  });

  it("?search= rỗng hoặc chỉ khoảng trắng: vẫn là lưới danh mục như cũ", async () => {
    for (const s of ["", "   ", undefined]) {
      const html = renderToStaticMarkup((await ProductsPage(sp({ search: s }))) as ReactElement);
      expect(html).toContain('data-grid="categories"');
      expect(html).toContain("Tất cả sản phẩm");
    }
  });

  it("không có ?search=: không đổi hành vi, không gọi ProductListModule", async () => {
    const html = renderToStaticMarkup((await ProductsPage(sp({}))) as ReactElement);
    expect(html).toContain('data-grid="categories"');
    expect(listModule).not.toHaveBeenCalled();
  });

  it("metadata: có ?search= thì noindex,follow, canonical về /san-pham, tiêu đề có từ khoá", async () => {
    const m = await generateMetadata(sp({ search: "âm trần" }));
    expect(m.robots).toEqual({ index: false, follow: true });
    expect(String(m.alternates?.canonical)).toMatch(/\/san-pham$/);
    expect(String(m.title)).toContain("âm trần");
  });

  it("metadata: không có ?search= thì giữ nguyên (không robots, tiêu đề hub)", async () => {
    const m = await generateMetadata(sp({}));
    expect(m.robots).toBeUndefined();
    expect(m.title).toBe("Tiêu đề hub");
  });
});
