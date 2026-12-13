import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// elc-temp#63: thực thể "search" của ProductListModule = mọi sản phẩm đã xuất bản, lọc theo từ khoá.
const getProducts = vi.fn();
vi.mock("@/modules/catalog/presentation/actions", () => ({ getProductsAction: (a: unknown) => getProducts(a) }));
vi.mock("@/modules/category/presentation/actions", () => ({ getCategoriesAction: async () => ({ data: [] }) }));
vi.mock("@/modules/hp-page/presentation/actions", () => ({ getHpPagesAction: async () => ({ data: [] }) }));
vi.mock("@/modules/faq", () => ({ FAQAccordion: () => null, getFAQsAction: vi.fn(async () => ({ data: [] })) }));
vi.mock("@/shared/lib/content-variables-actions", () => ({ resolveContentVariablesAction: async () => ({}) }));
vi.mock("@/shared/lib/content-variables", () => ({ resolveContentVariablesInDoc: async () => null }));
vi.mock("@/modules/catalog/presentation/components/ProductGrid", () => ({ ProductGrid: ({ products }: { products: { name: string }[] }) => <ul>{products.map((p) => <li key={p.name}>{p.name}</li>)}</ul> }));
vi.mock("@/modules/catalog/presentation/components/public/ProductFilterDialogButton", () => ({ ProductFilterDialogButton: () => null }));
vi.mock("@/modules/catalog/presentation/components/public/ProductSearchBox", () => ({ ProductSearchBox: () => null }));
vi.mock("@/modules/catalog/presentation/components/public/ProductSortSelect", () => ({ ProductSortSelect: () => null }));
vi.mock("@/modules/catalog/presentation/components/public/ProductDetailModule", () => ({ MERCHANT_RETURN_POLICY: {}, MERCHANT_SHIPPING_DETAILS: {} }));
vi.mock("@/modules/event/presentation/components/TrackSearch", () => ({ TrackSearch: (p: { term: string; results: number }) => <i data-track={p.term} data-results={p.results} /> }));
vi.mock("@/shared/components/organisms/layout/user/breadcrumbs", () => ({ Breadcrumbs: ({ items }: { items: { label: string; href: string }[] }) => <nav data-crumbs={items.map((i) => `${i.label}|${i.href}`).join(",")} /> }));
vi.mock("@/shared/components/organisms/layout/user/recently-viewed-section", () => ({ RecentlyViewedSection: () => null }));
vi.mock("@/shared/components/organisms/layout/user/scroll-to-top", () => ({ ScrollToTop: () => null }));

import { ProductListModule } from "../ProductListModule";
import { searchEntity } from "../../../search-entity";

const product = (name: string) => ({ id: name, name, slug: name, images: [], brand: { name: "Daikin" }, createdAt: "2026-01-01", displayStockStatus: "in_stock" });
const empty = { brands: [], price: { min: 0, max: 0 }, attributes: [] };
const render = async (q: string) => renderToStaticMarkup(await ProductListModule({ entity: searchEntity(q), searchParams: { search: q } }));

beforeEach(() => getProducts.mockReset());

describe("ProductListModule với thực thể tìm kiếm (elc-temp#63)", () => {
  it("lọc theo từ khoá, chỉ sản phẩm đã xuất bản, không giới hạn danh mục/thương hiệu", async () => {
    getProducts.mockResolvedValue({ data: [product("Daikin A"), product("Daikin B")], totalCount: 2, facets: empty, error: null });
    const html = await render("daikin");
    const arg = getProducts.mock.calls[0][0];
    expect(arg.search).toBe("daikin");
    expect(arg.status).toBe("published");
    expect(arg.categoryIds).toBeUndefined();
    expect(arg.brandIds).toBeUndefined();
    expect(html).toContain("Daikin A");
    expect(html).toContain("Daikin B");
    expect(html).toContain("daikin"); // tiêu đề nhắc từ khoá
  });

  it("ghi lượt tìm bằng TrackSearch với số kết quả thật", async () => {
    getProducts.mockResolvedValue({ data: [product("Daikin A")], totalCount: 1, facets: empty, error: null });
    expect(await render("daikin")).toContain('data-track="daikin" data-results="1"');
  });

  it("không khớp: trạng thái rỗng 'Không có sản phẩm khớp' và vẫn ghi lượt tìm với 0 kết quả", async () => {
    getProducts.mockResolvedValue({ data: [], totalCount: 0, facets: empty, error: null });
    const html = await render("zzzzxq");
    expect(html).toContain("Không có sản phẩm khớp");
    expect(html).toContain("zzzzxq");
    expect(html).toContain('data-track="zzzzxq" data-results="0"');
  });

  it("lỗi tải danh sách: không ghi lượt tìm (0 không phải điều từ khoá tìm thấy)", async () => {
    getProducts.mockResolvedValue({ data: [], totalCount: 0, facets: empty, error: "boom" });
    expect(await render("daikin")).not.toContain("data-track");
  });

  it("không dựng JSON-LD CollectionPage cho trang kết quả (trang noindex), breadcrumb về /san-pham", async () => {
    getProducts.mockResolvedValue({ data: [product("Daikin A")], totalCount: 1, facets: empty, error: null });
    const html = await render("daikin");
    expect(html).not.toContain("application/ld+json");
    expect(html).toContain('data-crumbs="Sản phẩm|/san-pham,');
  });
});
