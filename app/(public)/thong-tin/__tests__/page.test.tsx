import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => (n === "public_ui" && cookie.value ? { value: cookie.value } : undefined) }) }));
vi.mock("next/image", () => ({ default: (p: { src: string; alt?: string }) => <img alt={p.alt ?? ""} src={p.src} /> }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("NEXT_NOT_FOUND"); }, usePathname: () => "/" }));

const branch = {
  id: "b1", slug: "ho-chi-minh", name: "Văn phòng TP.HCM", nameAlign: "left", address: "12 Nguyễn Huệ", phone: "0900 000 001", email: "a@elc.vn",
  mapsUrl: null, mapsEmbed: '<iframe src="https://maps.example/embed!4f10"></iframe>', description: null, isPublished: true, orderIndex: 0,
  images: [{ url: "/b.jpg", alt: "Văn phòng", isPrimary: true }],
};
vi.mock("@/modules/branch/presentation/actions", () => ({
  getBranchesAction: async () => ({ data: [branch], error: null }),
  getBranchBySlugAction: async (slug: string) => ({ data: slug === branch.slug ? branch : null, error: null }),
}));
vi.mock("@/modules/page/presentation/actions", () => ({
  getPagesAction: async () => ({ data: [{ id: "p1", title: "Chính sách bảo hành", slug: "chinh-sach-bao-hanh", isPublished: true, orderIndex: 0 }], error: null }),
}));
vi.mock("@/modules/settings", () => ({ getPublicLayoutData: async () => ({ contacts: [], branches: [] }) }));
vi.mock("@/shared/components/organisms/layout/user/preview-content", () => ({ PreviewContent: () => <p>Mô tả giả</p> }));
vi.mock("../ScrollToActiveBranch", () => ({ ScrollToActiveBranch: () => null }));

import InformationHub from "../page";
import BranchDetail from "../[slug]/page";

beforeEach(() => { cookie.value = undefined; });

describe("/thong-tin (giao diện mới mặc định)", () => {
  it("hub: một h1, một main, chính sách và cơ sở có liên kết, không còn lớp kiểu cũ", async () => {
    const html = renderToStaticMarkup(await InformationHub({}));
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html.match(/<main/g)).toHaveLength(1);
    expect(html).toContain('href="/chinh-sach-bao-hanh"');
    expect(html).toContain('href="/thong-tin/ho-chi-minh"');
    expect(html).not.toMatch(/type-(headline|title|heading)|animate-fade-in-up/);
  });

  it("hub cookie old: giao diện cũ", async () => {
    cookie.value = "old";
    expect(renderToStaticMarkup(await InformationHub({}))).toContain("type-");
  });

  it("chi tiết cơ sở: h1 là tên, địa chỉ, bản đồ có tiêu đề, giữ JSON-LD LocalBusiness", async () => {
    const html = renderToStaticMarkup(await BranchDetail({ params: Promise.resolve({ slug: "ho-chi-minh" }) }));
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Văn phòng TP.HCM");
    expect(html).toContain("12 Nguyễn Huệ");
    expect(html).toContain('title="Bản đồ Văn phòng TP.HCM"');
    expect(html).toContain("maps.example/embed!4f15");
    expect(html).toContain("application/ld+json");
    expect(html).not.toMatch(/type-(headline|title)|animate-fade-in-up/);
  });

  it("chi tiết cơ sở không có: 404", async () => {
    await expect(BranchDetail({ params: Promise.resolve({ slug: "khong-co" }) })).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
