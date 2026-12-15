import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({ default: (p: { src: string; alt?: string }) => <img alt={p.alt ?? ""} src={p.src} /> }));
vi.mock("@/modules/event", () => ({ TrackView: () => <span data-track-view /> }));
vi.mock("@/modules/inquiry", () => ({ trackContactClick: () => {} }));
vi.mock("@/modules/inquiry/presentation/components/LeadForm", () => ({ LeadForm: ({ triggerLabel }: { triggerLabel: string }) => <button type="button">{triggerLabel}</button> }));

import type { ServiceWithRelations } from "@/modules/service/domain/types";
import { ContactProvider } from "@/shared/providers/contact-provider";
import { ServiceDetailRex } from "../service-detail-rex";
import { ServiceHubRex } from "../service-hub-rex";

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
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

function svc(over: Partial<ServiceWithRelations> = {}): ServiceWithRelations {
  return {
    id: "s1", title: "Thi công điều hòa VRV", titleAlign: "left", slug: "thi-cong-vrv", labels: ["Khảo sát báo giá miễn phí"], line: "thi-cong",
    briefPrompts: ["Diện tích sàn", "Số tầng"], briefFields: [], categoryIds: [], description: "Hệ thống trung tâm cho công trình.", content: null,
    images: [{ url: "/a.jpg", alt: "Dàn nóng VRV", caption: "Dàn nóng lắp trên mái" } as never], metaTitle: null, metaDescription: null,
    isPublished: true, orderIndex: 0, createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-02-03T00:00:00Z", deletedAt: null, ...over,
  };
}
const sections = [
  { line: "thi-cong" as const, services: [svc(), svc({ id: "s2", title: "Cấp gió tươi", slug: "cap-gio-tuoi", images: [] })] },
  { line: "dich-vu" as const, services: [svc({ id: "s3", title: "Vệ sinh máy lạnh", slug: "ve-sinh", line: "dich-vu" })] },
];

describe("trang /dich-vu giao diện mới", () => {
  it("một h1, mỗi mảng là một pane có h2, mỗi dịch vụ một h3 là liên kết tới trang chi tiết", () => {
    const el = mount(<ServiceHubRex sections={sections} />);
    expect(el.querySelectorAll("h1")).toHaveLength(1);
    expect(el.querySelector("h1")?.textContent).toBe("Dịch vụ điều hòa và thông gió");
    expect([...el.querySelectorAll("h2")].map((h) => h.textContent)).toEqual(["Thi công hệ thống", "Dịch vụ máy lạnh"]);
    const h3 = [...el.querySelectorAll("h3 a")] as HTMLAnchorElement[];
    expect(h3.map((a) => a.getAttribute("href"))).toEqual(["/dich-vu/thi-cong-vrv", "/dich-vu/cap-gio-tuoi", "/dich-vu/ve-sinh"]);
  });
  it("có đường dẫn trang (nav, danh sách thứ tự) và JSON-LD BreadcrumbList; nút Zalo theo mảng, không có Đặt lịch lẫn", () => {
    const el = mount(<ServiceHubRex sections={sections} />);
    expect(el.querySelector("nav[aria-label='Đường dẫn trang'] ol")).toBeTruthy();
    expect(el.querySelector("script[type='application/ld+json']")?.textContent).toContain("BreadcrumbList");
    const zalo = [...el.querySelectorAll("a[target='_blank']")].map((a) => a.textContent);
    expect(zalo).toEqual(["Nhận khảo sát và báo giá", "Nhận khảo sát và báo giá", "Đặt lịch"]);
  });
  it("không lộ lớp của giao diện cũ và không có gạch ngang dài trong chữ", () => {
    const el = mount(<ServiceHubRex sections={sections} />);
    expect(el.innerHTML).not.toMatch(/type-(display|title|headline)|rounded-2xl|bg-muted\/30|shadow-xs/);
    expect(el.textContent).not.toContain("—");
    expect(el.querySelector("main")?.getAttribute("data-surface")).toBe("marketing");
  });
  it("không có dịch vụ nào: vẫn một h1 và câu báo trống kèm bước tiếp", () => {
    const el = mount(<ServiceHubRex sections={[]} />);
    expect(el.querySelectorAll("h1")).toHaveLength(1);
    expect(el.textContent).toContain("chưa có dịch vụ nào được đăng tải");
    expect(el.querySelector("a[href='/form']")).toBeTruthy();
  });
});

describe("trang /dich-vu/[slug] giao diện mới", () => {
  const faqs = [{ id: "f1", ownerType: "service", ownerId: "s1", question: "Bao lâu thì khảo sát?", answer: "Sau khi kỹ sư xem bản vẽ.", orderIndex: 0, isPublished: true, createdAt: "", updatedAt: "" }] as never;
  const related = [svc({ id: "s2", title: "Cấp gió tươi", slug: "cap-gio-tuoi", images: [] })];

  it("một h1 là tên dịch vụ, nhãn mảng phía trên, ảnh có alt và chú thích, đường dẫn trang", () => {
    const el = mount(<ServiceDetailRex service={svc()} faqs={[]} related={[]}><p>Bài viết</p></ServiceDetailRex>);
    expect(el.querySelectorAll("h1")).toHaveLength(1);
    expect(el.querySelector("h1")?.textContent).toBe("Thi công điều hòa VRV");
    expect(el.textContent).toContain("Thi công hệ thống");
    expect(el.querySelector("figure img")?.getAttribute("alt")).toBe("Dàn nóng VRV");
    expect(el.querySelector("figcaption")?.textContent).toBe("Dàn nóng lắp trên mái");
    expect(el.querySelector("nav[aria-label='Đường dẫn trang'] [aria-current='page']")?.textContent).toBe("Thi công điều hòa VRV");
    expect(el.querySelector("[data-track-view]")).toBeTruthy();
  });
  it("hai chỗ nhắn Zalo (đầu và cuối) cộng yêu cầu tư vấn; khối cuối liệt kê điều cần gửi", () => {
    const el = mount(<ServiceDetailRex service={svc()} faqs={[]} related={[]} />);
    expect([...el.querySelectorAll("a[target='_blank']")]).toHaveLength(2);
    expect([...el.querySelectorAll("button")].filter((b) => b.textContent === "Yêu cầu tư vấn")).toHaveLength(2);
    expect(el.textContent).toContain("Gửi sẵn những thông tin này để được báo giá nhanh hơn");
    expect([...el.querySelectorAll("li")].map((l) => l.textContent)).toEqual(expect.arrayContaining(["Diện tích sàn", "Số tầng", "Khảo sát báo giá miễn phí"]));
  });
  it("nội dung bài, hỏi đáp (nằm trong HTML), ngày cập nhật, JSON-LD và dịch vụ liên quan", () => {
    const el = mount(<ServiceDetailRex service={svc()} faqs={faqs} related={related}><p>Bài viết</p></ServiceDetailRex>);
    expect(el.textContent).toContain("Bài viết");
    expect(el.querySelector("details summary")?.textContent).toBe("Bao lâu thì khảo sát?");
    expect(el.textContent).toContain("Sau khi kỹ sư xem bản vẽ.");
    expect(el.querySelector("time")?.getAttribute("datetime")).toBe("2026-02-03T00:00:00.000Z");
    const ld = [...el.querySelectorAll("script[type='application/ld+json']")].map((s) => s.textContent).join("");
    expect(ld).toMatch(/"WebPage"/);
    expect(ld).toMatch(/"Service"/);
    expect(ld).toMatch(/FAQPage/);
    expect(ld).toMatch(/BreadcrumbList/);
    expect(el.querySelector("h3 a")?.getAttribute("href")).toBe("/dich-vu/cap-gio-tuoi");
  });
  it("thiếu ảnh, mô tả, nhãn, hỏi đáp, dịch vụ liên quan: không vẽ khối trống, không lộ lớp cũ, không gạch ngang dài", () => {
    const el = mount(<ServiceDetailRex service={svc({ images: [], description: null, labels: null, briefPrompts: [] })} faqs={[]} related={[]} />);
    expect(el.querySelector("figure")).toBeNull();
    expect(el.querySelector("details")).toBeNull();
    expect([...el.querySelectorAll("h2")].map((h) => h.textContent)).not.toContain("Dịch vụ liên quan");
    expect(el.innerHTML).not.toMatch(/type-(display|title|headline)|rounded-2xl|bg-muted\/30|shadow-xs/);
    expect(el.textContent).not.toContain("—");
    expect(el.textContent).not.toContain("–");
    expect(el.textContent).toContain("Nhắn Zalo để được tư vấn và báo giá");
  });
});
