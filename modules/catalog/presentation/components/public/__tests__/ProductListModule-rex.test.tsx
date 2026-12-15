import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

// elc-temp#115: nhánh danh sách (nhóm, danh mục, thương hiệu, tìm kiếm) của /san-pham/[slug] theo giao diện mới.
const getProducts = vi.fn();
const getFaqs = vi.fn();
vi.mock("@/modules/catalog/presentation/actions", () => ({ getProductsAction: (a: unknown) => getProducts(a) }));
vi.mock("@/modules/category/presentation/actions", () => ({
  getCategoriesAction: async () => ({ data: [{ id: "c1", name: "Máy lạnh treo tường", slug: "may-lanh-treo-tuong", groupId: "g1", isHidden: false, orderIndex: 1 }] }),
}));
vi.mock("@/modules/hp-page/presentation/actions", () => ({ getHpPagesAction: async () => ({ data: [] }) }));
vi.mock("@/modules/faq", () => ({ FAQAccordion: () => <i data-old="faq" />, getFAQsAction: (...a: unknown[]) => getFaqs(...a) }));
vi.mock("@/shared/lib/content-variables-actions", () => ({ resolveContentVariablesAction: async () => ({}) }));
vi.mock("@/shared/lib/content-variables", () => ({ resolveContentVariablesInDoc: async (c: unknown) => c }));
vi.mock("@/shared/components/organisms/layout/user/preview-content", () => ({ PreviewContent: () => <p data-prose="mo-ta-dai" /> }));
vi.mock("@/shared/components/rex/blocks/prose", () => ({ Prose: () => <p data-prose="mo-ta-dai" /> }));
vi.mock("next/image", () => ({ default: (p: { alt: string; src: string }) => <span data-img={p.src} data-alt={p.alt} /> }));
vi.mock("@/modules/catalog/presentation/components/public/ProductFilterDialogButton", () => ({ ProductFilterDialogButton: () => <button data-control="filter">Lọc</button> }));
vi.mock("@/modules/catalog/presentation/components/public/ProductSearchBox", () => ({ ProductSearchBox: () => <form data-control="search" /> }));
vi.mock("@/modules/catalog/presentation/components/public/ProductSortSelect", () => ({ ProductSortSelect: () => <span data-control="sort" /> }));
vi.mock("@/modules/catalog/presentation/components/public/ProductDetailModule", () => ({ MERCHANT_RETURN_POLICY: {}, MERCHANT_SHIPPING_DETAILS: {} }));
vi.mock("@/modules/event/presentation/components/TrackSearch", () => ({ TrackSearch: (p: { term: string; results: number }) => <i data-track={p.term} data-results={p.results} /> }));
vi.mock("@/shared/components/organisms/layout/user/buy-now-button", () => ({ BuyNowButton: (p: { productSlug: string }) => <button data-buy={p.productSlug}>Mua ngay</button> }));
vi.mock("@/shared/components/organisms/layout/user/breadcrumbs", () => ({ Breadcrumbs: () => <nav data-old="crumbs" /> }));
vi.mock("@/shared/components/organisms/layout/user/recently-viewed-section", () => ({ RecentlyViewedSection: () => <i data-old="recent" /> }));
vi.mock("@/shared/components/organisms/layout/user/scroll-to-top", () => ({ ScrollToTop: () => <i data-old="top" /> }));
vi.mock("@/shared/components/organisms/layout/user/product-description", () => ({ ProductDescription: ({ children }: { children: React.ReactNode }) => <div data-old="desc">{children}</div> }));
vi.mock("@/modules/catalog/presentation/components/ProductGrid", () => ({ ProductGrid: () => <ul data-old="grid" /> }));

import { ProductListModule } from "../ProductListModule";
import { searchEntity } from "../../../search-entity";

const product = (slug: string, name: string, over: Record<string, unknown> = {}) => ({
  id: slug, name, slug, images: [{ url: `/${slug}.png`, alt: name }], brand: { name: "Daikin" }, category: { id: "c1" },
  createdAt: "2026-01-01", displayStockStatus: "in_stock", displayPrice: 12500000, variants: [], metaDescription: null, ...over,
});
const facets = { brands: [{ id: "b1", slug: "daikin", name: "Daikin", count: 2 }], price: { min: 0, max: 0 }, attributes: [] };
const category = { type: "category", data: { id: "c1", name: "Máy lạnh treo tường", slug: "may-lanh-treo-tuong", imageUrl: "/cat.png", content: { type: "doc" }, group: { id: "g1", name: "Máy lạnh", slug: "may-lanh" } } } as never;
const brand = { type: "brand", data: { id: "b1", name: "Daikin", slug: "daikin", logoUrl: "/logo.png", content: null, warrantyPolicy: "Bảo hành 24 tháng" } } as never;
const render = async (entity: unknown, sp = {}) => renderToStaticMarkup(await ProductListModule({ entity: entity as never, searchParams: sp, variant: "rex" }));

beforeEach(() => {
  getProducts.mockReset();
  getFaqs.mockReset();
  getFaqs.mockResolvedValue({ data: [] });
  getProducts.mockResolvedValue({ data: [product("a-1", "Daikin A"), product("b-2", "Daikin B", { displayPrice: 0 })], totalCount: 2, facets, error: null });
});

describe("ProductListModule variant rex (elc-temp#115)", () => {
  it("một h1, một main, đường dẫn có tên, không lộ lớp của giao diện cũ", async () => {
    const html = await render(category);
    expect(html.match(/<h1[ >]/g)).toHaveLength(1);
    expect(html.match(/<main[ >]/g)).toHaveLength(1);
    expect(html).toContain("Máy lạnh treo tường</h1>");
    expect(html).toContain('aria-label="Đường dẫn');
    expect(html).toContain('href="/san-pham/may-lanh"'); // nhóm cha trong đường dẫn
    expect(html).not.toContain("public-catalog-page");
    expect(html).not.toContain("type-headline");
    expect(html).not.toContain("data-old=");
    expect(html).not.toContain("—");
  });

  it("mỗi sản phẩm là một thẻ có liên kết tới trang sản phẩm, giá hoặc 'Liên hệ báo giá'", async () => {
    const html = await render(category);
    expect(html).toContain('href="/san-pham/a-1"');
    expect(html).toContain('href="/san-pham/b-2"');
    expect(html).toContain("12.500.000đ");
    expect(html).toContain("Liên hệ báo giá");
    expect(html).toContain('data-buy="a-1"');
    expect(html).toContain("<h3"); // tên thẻ là h3 dưới h2 của khối lưới
  });

  it("giữ công cụ lọc: tìm, lọc, sắp xếp, và số sản phẩm", async () => {
    const html = await render(category);
    for (const c of ["search", "filter", "sort"]) expect(html).toContain(`data-control="${c}"`);
    expect(html).toContain("2 sản phẩm");
  });

  it("xem nhanh theo thương hiệu: liên kết thật tới trang thương hiệu, có tên nhóm", async () => {
    const html = await render(category);
    expect(html).toContain('aria-label="Xem nhanh theo phân khúc"');
    expect(html).toContain('href="/san-pham/daikin"');
    expect(html).toContain("Thương hiệu");
  });

  it("JSON-LD CollectionPage + ItemList giữ như bản cũ, FAQ thì thêm FAQPage và hiện khối hỏi đáp", async () => {
    getFaqs.mockResolvedValue({ data: [{ id: "f1", question: "Bảo hành bao lâu?", answer: "24 tháng." }] });
    const html = await render(category);
    expect(html).toContain('"@type":"CollectionPage"');
    expect(html).toContain('"numberOfItems":2');
    expect(html).toContain("https://schema.org/InStock");
    expect(html).toContain('"@type":"FAQPage"');
    expect(html).toContain("Bảo hành bao lâu?");
    expect(html).toContain('data-prose="mo-ta-dai"');
  });

  it("thương hiệu: logo, chính sách bảo hành, không hỏi nhóm cha", async () => {
    const html = await render(brand);
    expect(html).toContain('data-img="/logo.png"');
    expect(html).toContain("Bảo hành 24 tháng");
    expect(html).toContain("Daikin</h1>");
  });

  it("rỗng: nói rõ không có sản phẩm, có đường về danh mục; không lưới", async () => {
    getProducts.mockResolvedValue({ data: [], totalCount: 0, facets, error: null });
    const html = await render(category);
    expect(html).toContain("Không tìm thấy sản phẩm nào.");
    expect(html).toContain('href="/san-pham"');
    expect(html).not.toContain("data-buy=");
  });

  it("tìm kiếm: ghi lượt tìm, không JSON-LD, tiêu đề nhắc từ khoá, rỗng nhắc mã model", async () => {
    getProducts.mockResolvedValue({ data: [], totalCount: 0, facets, error: null });
    const html = await render(searchEntity("zzzz"), { search: "zzzz" });
    expect(html).toContain('data-track="zzzz" data-results="0"');
    expect(html).not.toContain("application/ld+json\"><");
    expect(html).not.toContain('"@type":"CollectionPage"');
    expect(html).toContain("Không có sản phẩm khớp");
    expect(html).toContain("zzzz");
  });

  it("bản cũ (variant mặc định) vẫn ra phần thân cũ", async () => {
    const html = renderToStaticMarkup(await ProductListModule({ entity: category, searchParams: {} }));
    expect(html).toContain("public-catalog-page");
  });
});
