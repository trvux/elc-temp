import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({ default: (p: { src: string; alt?: string }) => <img alt={p.alt ?? ""} src={p.src} /> }));

import type { CategorySectionData } from "@/shared/components/organisms/layout/user/category-sections-grid";
import { ProductHubRex } from "../product-hub-rex";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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
});

const product = (id: string, name: string, price: number | null) =>
  ({ id, name, slug: `${id}-slug`, images: [{ url: `/${id}.jpg`, alt: `Ảnh ${name}` }], displayPrice: price }) as never;

const sections: CategorySectionData[] = [
  {
    categoryId: "c1", categoryName: "Máy lạnh treo tường", categorySlug: "may-lanh-treo-tuong",
    groupId: "g1", groupName: "Máy lạnh", groupSlug: "may-lanh",
    initialProducts: [product("p1", "Daikin FTKB25", 9500000), product("p2", "LG V10", null)],
    totalCount: 59,
  },
  {
    categoryId: "c2", categoryName: "Máy lọc nước UF", categorySlug: "may-loc-nuoc-uf",
    groupId: "g2", groupName: "Máy lọc nước", groupSlug: "may-loc-nuoc",
    initialProducts: [product("p3", "UF 5 lõi", 4000000)],
    totalCount: 1,
  },
];

describe("hub /san-pham giao diện mới", () => {
  it("một h1; mỗi danh mục là một pane có h2; mỗi sản phẩm một h3 là liên kết tới trang sản phẩm", () => {
    const el = mount(<ProductHubRex sections={sections} />);
    expect(el.querySelectorAll("h1")).toHaveLength(1);
    expect(el.querySelector("h1")?.textContent).toBe("Tất cả sản phẩm");
    expect([...el.querySelectorAll("h2")].map((h) => h.textContent)).toEqual(["Máy lạnh treo tường", "Máy lọc nước UF"]);
    expect([...el.querySelectorAll("h3 a")].map((a) => a.getAttribute("href"))).toEqual(["/san-pham/p1-slug", "/san-pham/p2-slug", "/san-pham/p3-slug"]);
    expect(el.querySelector("main")?.getAttribute("data-surface")).toBe("marketing");
  });
  it("mỗi danh mục có liên kết 'Xem tất cả' kèm số sản phẩm tới trang danh mục (đường vào cho người và máy dò)", () => {
    const el = mount(<ProductHubRex sections={sections} />);
    const link = el.querySelector("a[href='/san-pham/may-lanh-treo-tuong']");
    expect(link?.textContent).toContain("Xem tất cả 59 sản phẩm");
  });
  it("giá hiện theo định dạng đ, không giá thì 'Liên hệ báo giá'; ảnh có alt", () => {
    const el = mount(<ProductHubRex sections={sections} />);
    expect(el.textContent).toContain("9.500.000đ");
    expect(el.textContent).toContain("Liên hệ báo giá");
    expect(el.querySelector("img")?.getAttribute("alt")).toBe("Ảnh Daikin FTKB25");
  });
  it("có đường dẫn trang và JSON-LD BreadcrumbList; mô tả (children) nằm sau lưới", () => {
    const el = mount(<ProductHubRex sections={sections}><p id="mo-ta">Mô tả dài</p></ProductHubRex>);
    expect(el.querySelector("nav[aria-label='Đường dẫn trang'] [aria-current='page']")?.textContent).toBe("Sản phẩm");
    expect(el.querySelector("script[type='application/ld+json']")?.textContent).toContain("BreadcrumbList");
    const html = el.innerHTML;
    expect(html.indexOf("mo-ta")).toBeGreaterThan(html.indexOf("Xem tất cả"));
  });
  it("không lộ lớp của giao diện cũ, không có gạch ngang dài", () => {
    const el = mount(<ProductHubRex sections={sections} />);
    expect(el.innerHTML).not.toMatch(/type-(display|title|headline|heading)|rounded-2xl|bg-muted\/30|shadow-xs|max-w-350/);
    expect(el.textContent).not.toContain("—");
  });
  it("không có sản phẩm: vẫn một h1, báo trống và lối gửi bản vẽ", () => {
    const el = mount(<ProductHubRex sections={[]} />);
    expect(el.querySelectorAll("h1")).toHaveLength(1);
    expect(el.textContent).toContain("Chưa có sản phẩm");
    expect(el.querySelector("a[href='/form']")).toBeTruthy();
  });
});
