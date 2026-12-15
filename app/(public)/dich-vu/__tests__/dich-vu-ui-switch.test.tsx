import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieValue = vi.hoisted(() => ({ v: undefined as string | undefined }));
const svc = vi.hoisted(() => ({
  id: "s1", title: "Thi công VRV", titleAlign: "left", slug: "thi-cong-vrv", labels: [], line: "thi-cong", briefPrompts: [], briefFields: [], categoryIds: [],
  description: "Mô tả ngắn.", content: { type: "doc", content: [] }, images: [], metaTitle: null, metaDescription: null, isPublished: true, orderIndex: 0,
  createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-02-03T00:00:00Z", deletedAt: null,
}));

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (cookieValue.v ? { value: cookieValue.v } : undefined) }) }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("404"); } }));
vi.mock("next/image", () => ({ default: (p: { src: string; alt?: string }) => <img alt={p.alt ?? ""} src={p.src} /> }));
vi.mock("@/modules/event", () => ({ TrackView: () => null }));
vi.mock("@/modules/inquiry", () => ({ trackContactClick: () => {} }));
vi.mock("@/modules/inquiry/presentation/components/LeadForm", () => ({ LeadForm: () => null }));
vi.mock("@/modules/faq", () => ({ getFAQsAction: async () => ({ data: [] }), FAQAccordion: () => null }));
vi.mock("@/modules/service/presentation/actions", () => ({
  getPublishedServicesByLineAction: async () => [{ line: "thi-cong", services: [svc] }],
  getServicesAction: async () => ({ data: [svc] }),
  getServiceBySlugAction: async () => svc,
}));
vi.mock("@/shared/components/organisms/layout/user/preview-content", () => ({ PreviewContent: () => <p>Nội dung bài</p> }));
vi.mock("@/shared/components/rex/blocks/prose", () => ({ Prose: () => <p>Nội dung bài</p> }));
vi.mock("@/shared/components/organisms/layout/user/related-services", () => ({ default: () => null }));
vi.mock("@/shared/components/organisms/layout/user/scroll-to-top", () => ({ ScrollToTop: () => null }));

import { ContactProvider } from "@/shared/providers/contact-provider";
import ServicesHub from "../page";
import ServiceSlugPage from "../[slug]/page";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLElement | undefined;
function mount(el: ReactElement): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(<ContactProvider contacts={[]}>{el}</ContactProvider>));
  return host;
}
beforeEach(() => { cookieValue.v = undefined; });
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

describe("công tắc giao diện của /dich-vu (cookie public_ui)", () => {
  it("hub: mặc định ra giao diện mới, giữ JSON-LD ItemList; public_ui=old ra giao diện cũ", async () => {
    let el = mount(await ServicesHub());
    expect(el.querySelector("main")?.getAttribute("data-surface")).toBe("marketing");
    expect(el.querySelectorAll("h1")).toHaveLength(1);
    expect(el.innerHTML).toContain("ItemList");
    act(() => root?.unmount());
    host?.remove();
    cookieValue.v = "old";
    el = mount(await ServicesHub());
    expect(el.querySelector("main")?.getAttribute("data-surface")).toBeNull();
    expect(el.innerHTML).toContain("ItemList");
  });
  it("chi tiết: mặc định ra giao diện mới kèm bài viết; public_ui=old ra giao diện cũ", async () => {
    const el = mount(await ServiceSlugPage({ params: Promise.resolve({ slug: "thi-cong-vrv" }) }));
    expect(el.querySelector("main")?.getAttribute("data-surface")).toBe("marketing");
    expect(el.textContent).toContain("Nội dung bài");
    expect(el.querySelectorAll("h1")).toHaveLength(1);
    act(() => root?.unmount());
    host?.remove();
    cookieValue.v = "old";
    // Bản cũ là server component bất đồng bộ (không mount được ở jsdom): kiểm page trả đúng nó, không phải bản mới.
    const old = (await ServiceSlugPage({ params: Promise.resolve({ slug: "thi-cong-vrv" }) })) as ReactElement<{ service: { slug: string } }>;
    expect((old.type as { name: string }).name).toBe("ServiceDetailModule");
    expect(old.props.service.slug).toBe("thi-cong-vrv");
  });
});
