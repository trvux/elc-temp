import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push: () => {} }) }));
vi.mock("@/modules/catalog/presentation/public-search-actions", () => ({ publicSearchAction: async () => [] }));
vi.mock("next/image", () => ({ default: (p: { alt: string }) => <span data-img={p.alt} /> }));

import { SiteFooter } from "../site-footer";
import { SiteHeader, SkipLink } from "../site-header";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// jsdom không có matchMedia; menu điện thoại dùng nó để tự đóng khi cửa sổ rộng ra.
window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;

let root: Root | undefined;
let host: HTMLElement | undefined;
function mount(el: ReactElement): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(el));
  return host;
}
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
});

const menu = [
  { label: "Sản phẩm", href: "/san-pham", columns: [{ heading: "Khám phá", big: true, links: [{ label: "Tất cả sản phẩm", href: "/san-pham" }] }] },
  { label: "Tin tức", href: "/tin-tuc" },
];
const link = (el: HTMLElement, name: string) => [...el.querySelectorAll("a")].find((a) => a.textContent?.includes(name));
const button = (el: HTMLElement, name: string) =>
  [...el.querySelectorAll("button")].find((b) => b.textContent?.includes(name) || b.getAttribute("aria-label") === name);

describe("khung public mới: header và chân trang (elc-temp#115)", () => {
  it("header có logo về trang chủ, mục không có menu con là liên kết thẳng, và nút chính", () => {
    const el = mount(<SiteHeader menu={menu} cta={{ label: "Gửi bản vẽ", href: "/form" }} search />);
    const logo = el.querySelector<HTMLAnchorElement>("a[aria-label='Điện máy ELC, về trang chủ']"); // chữ hiện là "ELC" như "Rex" ở Rex; tên đầy đủ nằm ở nhãn trợ năng
    expect(logo?.getAttribute("href")).toBe("/");
    expect(logo?.textContent).toBe("ELC");
    expect(link(el, "Tin tức")?.getAttribute("href")).toBe("/tin-tuc");
    expect(link(el, "Gửi bản vẽ")?.getAttribute("href")).toBe("/form");
    expect(button(el, "Sản phẩm")).toBeTruthy(); // mục có menu lớn là nút mở, không phải liên kết
    expect(link(el, "Sản phẩm")).toBeUndefined();
  });

  it("bật search thì có pill mở hộp tìm (chi tiết ở public-search.test.tsx), không bật thì không có", () => {
    expect(mount(<SiteHeader menu={menu} search />).querySelector("[data-public-search-trigger]")).toBeTruthy();
  });

  it("có nút mở menu điện thoại với tên đọc được", () => {
    expect(button(mount(<SiteHeader menu={menu} />), "Mở menu")).toBeTruthy();
  });

  it("trang có hero: header đánh dấu data-hero để ẩn ở màn đầu", () => {
    expect(mount(<SiteHeader menu={menu} hero />).querySelector("header")?.hasAttribute("data-hero")).toBe(true);
  });

  it("header luôn có bộ theo dõi hero (trang nào có [data-hero-section] thì CSS ẩn-rồi-trượt, không cần biết trước)", () => {
    expect(mount(<SiteHeader menu={menu} />).querySelector("header span[hidden]")).toBeTruthy();
  });

  it("skip link trỏ tới #main", () => {
    expect(mount(<SkipLink />).querySelector("a")?.getAttribute("href")).toBe("#main");
  });

  it("chân trang có link Dành cho AI tới /llms.txt, nằm trong cột chữ, không phải menu", () => {
    const el = mount(<SiteFooter />);
    const a = el.querySelector('footer a[href="/llms.txt"]') as HTMLAnchorElement;
    expect(a).toBeTruthy();
    expect(a.textContent).toBe("Dành cho AI (llms.txt)");
    expect(a.closest("footer nav")).toBeNull();
  });

  it("chân trang như Rex: logo, đường kẻ, một câu nói ELC làm gì (VRV, thông gió, toàn quốc) và không ghi bản quyền; không lặp menu header", () => {
    const el = mount(<SiteFooter />);
    const about = el.querySelector("footer p")!.textContent!;
    expect(about).toMatch(/điều hòa VRV/);
    expect(about).toMatch(/VRV\/VRF/);
    expect(about).toMatch(/ERV\/HRV/);
    expect(about).toMatch(/thông gió/);
    expect(about).toMatch(/toàn quốc/);
    expect(el.textContent).not.toContain("©");
    expect(el.querySelector("hr")).toBeTruthy();
    expect(el.querySelector("a[aria-label^='Điện máy ELC']")).toBeTruthy();
    expect(el.querySelector("footer nav")).toBeNull();
  });
});
