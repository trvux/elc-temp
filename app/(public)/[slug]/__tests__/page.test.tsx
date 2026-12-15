import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (n === "public_ui" && cookie.value ? { value: cookie.value } : undefined) }) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_NOT_FOUND"); }, usePathname: () => "/" }));
vi.mock("@/modules/page/presentation/actions", () => ({
  getPageBySlugAction: async (slug: string) => ({
    data: slug === "chinh-sach-bao-hanh" ? { id: "p1", title: "Chính sách bảo hành", titleAlign: "center", slug, isPublished: true, content: null, createdAt: "2026-12-01T00:00:00Z" } : slug === "nhap" ? { id: "p2", title: "Nháp", slug, isPublished: false, createdAt: "" } : null,
    error: null,
  }),
}));
vi.mock("@/shared/components/organisms/layout/user/preview-content", () => ({ PreviewContent: () => <p>Nội dung giả</p> }));
vi.mock("@/shared/components/rex/blocks/prose", () => ({ Prose: () => <p>Nội dung giả</p> }));

import StaticPage from "../page";

beforeEach(() => { cookie.value = undefined; });
const render = async (slug: string) => renderToStaticMarkup(await StaticPage({ params: Promise.resolve({ slug }) }));

describe("/[slug] trang tĩnh (giao diện mới mặc định)", () => {
  it("một h1 là tiêu đề, một main, thân trong article, đường dẫn Thông tin, tiêu đề căn giữa", async () => {
    const html = await render("chinh-sach-bao-hanh");
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html.match(/<main/g)).toHaveLength(1);
    expect(html).toContain("Chính sách bảo hành");
    expect(html).toMatch(/<article[^>]*>[\s\S]*Nội dung giả/);
    expect(html).toContain('href="/thong-tin"');
    expect(html).toContain("text-center");
    expect(html).not.toMatch(/type-(headline|title)|animate-fade-in-up|Quay lại đầu trang/);
  });

  it("cookie old: giao diện cũ", async () => {
    cookie.value = "old";
    expect(await render("chinh-sach-bao-hanh")).toContain("type-headline");
  });

  it("không có hoặc chưa đăng: 404", async () => {
    await expect(render("khong-co")).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(render("nhap")).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
