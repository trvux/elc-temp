import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const proj = { id: "p1", title: "Biệt thự Thảo Điền", slug: "biet-thu-thao-dien", images: [], isFeatured: false, isPublished: true, orderIndex: 1, projectTypeId: "t1", categories: [], services: [] };
vi.mock("@/modules/project/presentation/actions", () => ({
  getProjectsAction: async () => ({ success: true, data: [proj] }),
  getCategoriesByProjectTypeIdAction: async () => ({ success: true, data: [] }),
  getAdjacentProjectsAction: async () => ({ data: { prev: null, next: null } }),
}));
vi.mock("@/modules/category/presentation/actions", () => ({ getCategoriesAction: async () => ({ success: true, data: [] }) }));
vi.mock("@/modules/project-type/presentation/actions", () => ({ getProjectTypesAction: async () => ({ success: true, data: [] }) }));
vi.mock("@/modules/service/presentation/actions", () => ({ getServicesAction: async () => ({ success: true, data: [] }) }));
vi.mock("next/image", () => ({ default: (p: { alt?: string }) => <img alt={p.alt ?? ""} /> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({}), usePathname: () => "/du-an", useSearchParams: () => new URLSearchParams(), useParams: () => ({}) }));
vi.mock("../../../../shared/providers/filter-transition-provider", () => ({ useFilterTransition: () => ({ isPending: false, startTransition: (f: () => void) => f() }) }));

import { ProjectListModule } from "@/modules/project/presentation/components/public/ProjectListModule";

describe("ProjectListModule chọn giao diện theo cờ rex", () => {
  it("rex: khung mới (marketing), một h1, liên kết dự án, vẫn giữ JSON-LD ItemList và breadcrumb", async () => {
    const html = renderToStaticMarkup(await ProjectListModule({ searchParams: {}, rex: true }));
    expect(html).toContain('data-surface="marketing"');
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain('href="/du-an/biet-thu-thao-dien"');
    expect(html).toContain('"@type":"ItemList"');
    expect(html).toContain('"@type":"BreadcrumbList"');
  });

  it("không có cờ (cookie public_ui=old): giữ giao diện cũ, không có khung mới", async () => {
    const html = renderToStaticMarkup(await ProjectListModule({ searchParams: {} }));
    expect(html).not.toContain('data-surface="marketing"');
    expect(html).toContain('href="/du-an/biet-thu-thao-dien"');
  });
});
