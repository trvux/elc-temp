import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (n === "public_ui" && cookie.value ? { value: cookie.value } : undefined) }) }));
vi.mock("next/image", () => ({ default: (p: { src: string; alt?: string }) => <img alt={p.alt ?? ""} src={p.src} /> }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_NOT_FOUND"); }, usePathname: () => "/" }));

const news = vi.hoisted(() => {
  const mk = (id: string, slug: string, title: string, extra = {}) => ({
    id, slug, title, isPublished: true, content: null, metaDescription: `Tóm tắt ${title}`, categoryId: null,
    createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-02T00:00:00Z", images: [], titleAlign: "left", ...extra,
  });
  return { list: [mk("1", "bai-mot", "Bài một"), mk("2", "bai-hai", "Bài hai"), mk("3", "bai-ba", "Bài ba")], mk };
});
vi.mock("@/modules/news/presentation/actions", () => ({
  getNewsAction: async () => ({ data: news.list, error: null }),
  getNewsBySlugAction: async (slug: string) => ({ data: news.list.find((n) => n.slug === slug) ?? null, error: null }),
}));
vi.mock("@/modules/catalog/presentation/actions", () => ({ getProductsAction: async () => ({ data: [], totalCount: 0 }) }));
vi.mock("@/modules/catalog/presentation/components/ProductCard", () => ({ ProductCard: () => null }));
vi.mock("@/modules/category/presentation/actions", () => ({ getCategoriesAction: async () => ({ data: [], error: null }) }));
vi.mock("@/modules/group/presentation/actions", () => ({ getGroupsAction: async () => ({ data: [], error: null }) }));
vi.mock("@/modules/faq", () => ({ getFAQsAction: async () => ({ data: [] }), FAQAccordion: () => null }));
vi.mock("@/shared/components/organisms/layout/user/preview-content", () => ({ PreviewContent: () => <p>Thân bài giả</p> }));
vi.mock("@/shared/components/organisms/layout/user/share-button", () => ({ ShareButton: () => <button type="button">Chia sẻ</button> }));
vi.mock("@/shared/components/rex/blocks/prose", () => ({ Prose: () => <p>Thân bài giả</p> }));
vi.mock("@/shared/components/rex/blocks/share-button", () => ({ ShareButton: () => <button type="button">Chia sẻ</button> }));

import NewsHub from "../page";
import NewsDetailPage from "../[slug]/page";

beforeEach(() => { cookie.value = undefined; });
const hub = async () => renderToStaticMarkup(await NewsHub());
const detail = async (slug: string) => renderToStaticMarkup(await NewsDetailPage({ params: Promise.resolve({ slug }) }));

describe("/tin-tuc (giao diện mới mặc định)", () => {
  it("một h1, một main, danh sách bài liên kết đúng, giữ JSON-LD ItemList, không còn lớp kiểu cũ", async () => {
    const html = await hub();
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html.match(/<main/g)).toHaveLength(1);
    expect(html).toContain('href="/tin-tuc/bai-mot"');
    expect(html).toContain("application/ld+json");
    expect(html).toContain('"@type":"ItemList"');
    expect(html).not.toMatch(/type-(headline|title|heading)|animate-fade-in-up|Quay lại đầu trang/);
  });

  it("cookie public_ui=old: ra giao diện cũ", async () => {
    cookie.value = "old";
    expect(await hub()).toContain("type-");
  });

  it("chi tiết: h1 là tiêu đề bài, thân bài, bài liên quan, giữ JSON-LD Article, đường dẫn Tin tức", async () => {
    const html = await detail("bai-mot");
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Bài một");
    expect(html).toContain("Thân bài giả");
    expect(html).toContain("Bài viết liên quan");
    expect(html).toContain('href="/tin-tuc/bai-hai"');
    expect(html).toContain('"@type":"Article"');
    expect(html).toContain('aria-label="Đường dẫn"');
    expect(html).not.toMatch(/type-(headline|title|heading)|animate-fade-in-up/);
  });

  it("chi tiết: bài không tồn tại hoặc chưa đăng thì 404", async () => {
    news.list.push(news.mk("9", "nhap", "Nháp", { isPublished: false }));
    await expect(detail("khong-co")).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(detail("nhap")).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("chi tiết cookie old: giao diện cũ", async () => {
    cookie.value = "old";
    expect(await detail("bai-mot")).toContain("type-headline");
  });
});
