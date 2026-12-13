import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ push }) }));
vi.mock("next/image", () => ({ default: (p: { alt: string }) => <span data-img={p.alt} /> }));
const action = vi.fn();
vi.mock("@/modules/catalog/presentation/public-search-actions", () => ({ publicSearchAction: (q: string) => action(q) }));

import { SiteHeader } from "../site-header";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
// cmdk gọi scrollIntoView, jsdom không có.
Element.prototype.scrollIntoView = () => {};
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;

let root: Root | undefined;
let host: HTMLElement | undefined;
function mount(el: ReactElement): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(el));
  return host;
}
beforeEach(() => {
  vi.useFakeTimers();
  action.mockReset();
  push.mockReset();
});
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
  host = undefined;
  vi.useRealTimers();
  document.body.innerHTML = "";
});

const menu = [{ label: "Tin tức", href: "/tin-tuc" }];
const pill = () => document.querySelector<HTMLButtonElement>("[data-public-search-trigger]");
const input = () => document.querySelector<HTMLInputElement>("[cmdk-input]");
function type(value: string) {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input()!, value);
    input()!.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

describe("header public: pill tìm + hộp ⌘K (elc-temp#245)", () => {
  it("header có pill 'Tìm mã model' kèm ⌘K, không còn form GET", () => {
    const el = mount(<SiteHeader menu={menu} search />);
    expect(pill()?.textContent).toContain("Tìm mã model");
    expect(pill()?.textContent).toContain("⌘K");
    expect(pill()?.getAttribute("aria-keyshortcuts")).toBe("Meta+K Control+K");
    expect(el.querySelector("form[role=search]")).toBeNull();
  });

  it("không bật search thì không có pill, ⌘K không làm gì", () => {
    mount(<SiteHeader menu={menu} />);
    expect(pill()).toBeNull();
    act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true })); });
    expect(input()).toBeNull();
  });

  it("bấm pill mở hộp; ⌘K và Ctrl+K đóng/mở", () => {
    mount(<SiteHeader menu={menu} search />);
    expect(input()).toBeNull();
    act(() => pill()!.click());
    expect(input()).not.toBeNull();
    act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", ctrlKey: true, bubbles: true })); });
    expect(input()).toBeNull();
    act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true, bubbles: true })); });
    expect(input()).not.toBeNull();
  });

  it("gõ từ 2 ký tự: hỏi server sau 200ms, hiện kết quả theo loại và dòng 'Xem tất cả kết quả'", async () => {
    action.mockResolvedValue([
      { kind: "product", id: "1", title: "Daikin FCNQ18MV1", meta: "Daikin · VRV", path: "/san-pham/fcnq18mv1" },
      { kind: "page", id: "8", title: "Chính sách bảo hành", path: "/bao-hanh" },
      { kind: "branch", id: "7", title: "Chi nhánh quận 7", path: "/chi-nhanh/quan-7" },
      { kind: "project", id: "3", title: "Văn phòng quận 7", path: "/du-an/van-phong-quan-7" },
      { kind: "service", id: "4", title: "Lắp đặt VRV", path: "/dich-vu/lap-dat-vrv" },
      { kind: "category", id: "5", title: "Cassette âm trần", path: "/danh-muc/cassette-am-tran" },
      { kind: "news", id: "2", title: "Cách chọn BTU", path: "/tin-tuc/chon-btu" },
    ]);
    mount(<SiteHeader menu={menu} search />);
    act(() => pill()!.click());
    type("fcnq");
    expect(action).not.toHaveBeenCalled();
    await act(async () => { await vi.advanceTimersByTimeAsync(200); });
    expect(action).toHaveBeenCalledWith("fcnq");
    const text = document.querySelector("[cmdk-list]")!.textContent!;
    expect(text).toContain("Daikin FCNQ18MV1");
    expect(text).toContain("Cách chọn BTU");
    // đủ 7 nhóm đã duyệt, đúng thứ tự (không có thương hiệu), bất kể backend trả thứ tự nào
    expect([...document.querySelectorAll("[cmdk-group-heading]")].map((h) => h.textContent)).toEqual(["Sản phẩm", "Danh mục", "Dịch vụ", "Dự án", "Chi nhánh", "Thông tin", "Tin tức"]);
    expect(document.querySelector<HTMLElement>("[cmdk-item][data-value='all']")?.textContent).toContain("Xem tất cả kết quả");
  });

  it("chọn kết quả đi tới path; chọn 'Xem tất cả' đi tới /san-pham?search=", async () => {
    action.mockResolvedValue([{ kind: "product", id: "1", title: "Daikin FCNQ18MV1", path: "/san-pham/fcnq18mv1" }]);
    mount(<SiteHeader menu={menu} search />);
    act(() => pill()!.click());
    type("a b");
    await act(async () => { await vi.advanceTimersByTimeAsync(200); });
    act(() => document.querySelector<HTMLElement>("[cmdk-item][data-value='product:1']")!.click());
    expect(push).toHaveBeenCalledWith("/san-pham/fcnq18mv1");
    act(() => pill()!.click());
    type("a b");
    await act(async () => { await vi.advanceTimersByTimeAsync(200); });
    act(() => document.querySelector<HTMLElement>("[cmdk-item][data-value='all']")!.click());
    expect(push).toHaveBeenLastCalledWith("/san-pham?search=a%20b");
  });

  it("một ký tự thì không hỏi server và chưa có dòng 'Xem tất cả'", async () => {
    mount(<SiteHeader menu={menu} search />);
    act(() => pill()!.click());
    type("a");
    await act(async () => { await vi.advanceTimersByTimeAsync(300); });
    expect(action).not.toHaveBeenCalled();
    expect(document.querySelector("[cmdk-item]")).toBeNull();
  });

  it("menu điện thoại có nút Tìm kiếm: bấm thì đóng menu và mở cùng hộp", async () => {
    mount(<SiteHeader menu={menu} search />);
    act(() => document.querySelector<HTMLElement>("[data-mobile-menu-trigger]")!.click());
    const btn = document.querySelector<HTMLButtonElement>("[data-mobile-menu] button[data-menu-search]");
    expect(btn?.textContent).toContain("Tìm mã model");
    act(() => btn!.click());
    await act(async () => { await vi.advanceTimersByTimeAsync(50); });
    expect(input()).not.toBeNull();
    expect(document.querySelector("[data-mobile-menu]")).toBeNull();
  });
});
