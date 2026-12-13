import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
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

  it("ô tìm gửi tới danh sách sản phẩm bằng tham số search (đã được trang đó xử lý)", () => {
    const el = mount(<SiteHeader menu={menu} search />);
    const form = el.querySelector("form[role=search]")!;
    expect(form.getAttribute("action")).toBe("/san-pham");
    expect(form.querySelector("input")?.getAttribute("name")).toBe("search");
  });

  it("không bật ô tìm thì không có ô tìm", () => {
    expect(mount(<SiteHeader menu={menu} />).querySelector("form[role=search]")).toBeNull();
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

  it("chân trang: cột liên kết, địa chỉ chi nhánh, liên hệ và dòng pháp lý", () => {
    const el = mount(
      <SiteFooter
        columns={[{ title: "Công ty", links: [["Tin tức", "/tin-tuc"]] }]}
        branches={[{ name: "Q1", address: "1 A" }]}
        contact={[{ label: "0900", href: "tel:0900" }]}
      >
        © 2026 Điện máy ELC
      </SiteFooter>,
    );
    expect(el.querySelector("nav[aria-label='Công ty']")).toBeTruthy();
    expect(el.textContent).toContain("1 A");
    expect(link(el, "0900")?.getAttribute("href")).toBe("tel:0900");
    expect(el.textContent).toContain("© 2026");
  });

  it("chân trang kiểu Aside: dải mời gửi bản vẽ, lưới cột, đường kẻ, bản quyền trái, liên hệ phải", () => {
    const el = mount(
      <SiteFooter
        cta={{ text: "Gửi bản vẽ để ELC tư vấn.", primary: { label: "Gửi bản vẽ", href: "/form" } }}
        columns={[{ title: "Công ty", links: [["Tin tức", "/tin-tuc"]] }]}
        branches={[{ name: "Q1", address: "1 A" }]}
        contact={[{ label: "0900", href: "tel:0900" }]}
      >
        © 2026
      </SiteFooter>,
    );
    expect(link(el, "Gửi bản vẽ")?.getAttribute("href")).toBe("/form");
    expect(el.querySelector("nav[aria-label='Công ty']")).toBeTruthy();
    const legal = el.querySelector("small")!.parentElement!;
    expect(legal.className).toContain("border-t");
    expect(legal.textContent).toContain("© 2026");
    expect(legal.querySelector("ul[aria-label='Liên hệ'] a")?.getAttribute("href")).toBe("tel:0900");
  });
});
