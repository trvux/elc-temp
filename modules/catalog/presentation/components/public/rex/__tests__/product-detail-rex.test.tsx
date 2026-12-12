import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/", useRouter: () => ({ refresh: () => {} }) }));
vi.mock("next/image", () => ({ default: (p: { alt: string; src: string }) => <span data-img={p.src} data-alt={p.alt} /> }));
vi.mock("@/modules/review/presentation/actions", () => ({ createReviewAction: vi.fn() }));
vi.mock("@/shared/hooks/use-recently-viewed", () => ({ useRecentlyViewed: () => ({ items: [], isLoading: false, trackView: () => {} }) }));
vi.mock("@/modules/event", () => ({ TrackView: () => null }));

import { ProductDetailView, type ProductDetailViewProps } from "../product-detail-view";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
window.matchMedia = ((q: string) => ({ matches: false, media: q, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;

// Embla cần các observer mà jsdom không có.
class Observer { observe() {} unobserve() {} disconnect() {} }
Object.assign(window, { IntersectionObserver: Observer, ResizeObserver: Observer });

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
  document.body.innerHTML = "";
});

const av = (id: string, code: string, name: string, valueText: string, groupLabel: string | null = null) =>
  ({ id, code, name, valueText, groupLabel, dataType: "text", unit: null, valueNumber: null, valueBoolean: null, valueOptions: [] });

function props(over: Partial<ProductDetailViewProps> = {}): ProductDetailViewProps {
  const rows = [
    av("1", "cong_suat_lam_lanh_btu", "Công suất làm lạnh", "9200 BTU/h"),
    av("2", "ma_dan_lanh", "Mã dàn lạnh", "FTKB25ZVMV", "Dàn lạnh"),
    av("3", "ma_dan_nong", "Mã dàn nóng", "RKB25ZVMV", "Dàn nóng"),
  ];
  return {
    product: {
      id: "p1", name: "Máy lạnh Daikin 1HP FTKB25ZVMV", slug: "ftkb25", images: [{ url: "https://x/1.webp", alt: "a" }],
      brand: { name: "Daikin" }, category: { id: "c", name: "Máy lạnh treo tường", slug: "may-lanh-treo-tuong" },
      variants: [{ id: "v", sku: "FTKB25ZVMV / RKB25ZVMV", isStandalone: true, isDefault: true, displayPrice: 9342593, originalPrice: 9342593, discountPercent: 0, stockStatus: "in_stock", optionValueIds: [] }],
      options: [], highlights: [],
      capacitySiblings: [
        { id: "p1", slug: "ftkb25", capacityLabel: "1 HP", isCurrent: true },
        { id: "p2", slug: "ftkb35", capacityLabel: "1.5 HP", isCurrent: false },
      ],
    } as never,
    attributeGroups: [{ label: null, rows: [rows[0]] }, { label: "Dàn lạnh", rows: [rows[1]] }, { label: "Dàn nóng", rows: [rows[2]] }] as never,
    description: <p>Đoạn mô tả cuối cùng.</p>,
    related: [], reviews: [], aggregate: { count: 0, average: 0 }, faqs: [{ id: "f", question: "Có bảo hành không?", answer: "Có, theo hãng." }] as never,
    services: [], shareUrl: "https://dienmayelc.com.vn/san-pham/ftkb25",
    ...over,
  };
}

const text = (el: HTMLElement) => el.textContent ?? "";

describe("trang chi tiết sản phẩm, giao diện mới (elc-temp#115)", () => {
  it("một h1, có mã model, giá kèm nhãn Giá", () => {
    const el = mount(<ProductDetailView {...props()} />);
    expect(el.querySelectorAll("h1")).toHaveLength(1);
    expect(text(el)).toContain("FTKB25ZVMV / RKB25ZVMV");
    expect(text(el)).toMatch(/Giá\s*9\.343\.000/);
  });

  it("không có giá thì ghi Liên hệ báo giá, không hiện 0", () => {
    const p = props();
    (p.product as { variants: { displayPrice: number }[] }).variants[0].displayPrice = 0;
    const el = mount(<ProductDetailView {...p} />);
    expect(text(el)).toContain("Liên hệ báo giá");
  });

  it("thông số, mô tả và câu hỏi nằm đủ trong HTML khi đang gập (để Google đọc)", () => {
    const el = mount(<ProductDetailView {...props()} />);
    for (const t of ["Công suất làm lạnh", "Mã dàn nóng", "Đoạn mô tả cuối cùng.", "Có, theo hãng."]) expect(text(el)).toContain(t);
    expect(el.querySelector("[hidden]")?.textContent ?? "").not.toContain("Đoạn mô tả");
  });

  it("mỗi thông số chỉ hiện một lần, giá nằm cột thông tin, cột phải chừa một ô trống", () => {
    const el = mount(<ProductDetailView {...props()} />);
    expect(text(el).split("Công suất làm lạnh")).toHaveLength(2);
    expect(text(el).split("Mã dàn nóng")).toHaveLength(2);
    const h1Column = el.querySelector("h1")!.closest("[data-column]")!;
    expect(h1Column.textContent).toContain("Giá");
    expect(el.querySelector("[data-empty-pane]")?.textContent).toBe("");
  });

  it("ảnh là carousel: đủ mọi ảnh trong HTML, có mũi tên và ảnh nhỏ", () => {
    const p = props();
    (p.product as { images: { url: string; alt: string }[] }).images = [{ url: "https://x/1.webp", alt: "một" }, { url: "https://x/2.webp", alt: "hai" }];
    const el = mount(<ProductDetailView {...p} />);
    const car = el.querySelector('[aria-roledescription="carousel"]')!;
    expect(car.querySelectorAll('[aria-roledescription="slide"]')).toHaveLength(2);
    expect(car.textContent).toContain("Ảnh trước");
    expect(car.textContent).toContain("Ảnh sau");
    expect(el.querySelectorAll('[aria-label^="Xem ảnh"]')).toHaveLength(2);
  });

  it("nói rõ giá gồm gì; không có giá thì không nói", () => {
    const line = "Giá thiết bị, đã gồm VAT. Chưa gồm công lắp, vật tư và vận chuyển.";
    expect(text(mount(<ProductDetailView {...props()} />))).toContain(line);
    const p = props();
    (p.product as { variants: { displayPrice: number }[] }).variants.forEach((v) => (v.displayPrice = 0));
    act(() => root!.unmount());
    expect(text(mount(<ProductDetailView {...p} />))).not.toContain("đã gồm VAT");
  });

  it("giá làm tròn nghìn như bản đang chạy", () => {
    const t = text(mount(<ProductDetailView {...props()} />));
    expect(t).toContain("9.343.000");
    expect(t).not.toContain("9.342.593");
  });

  it("nút Xem thêm mở và thu khối dài", () => {
    const el = mount(<ProductDetailView {...props()} />);
    const btn = [...el.querySelectorAll("button")].find((b) => b.textContent?.includes("Xem thêm"))!;
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    act(() => btn.click());
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    expect(btn.textContent).toContain("Thu gọn");
  });

  it("chia sẻ: Zalo, Facebook, Messenger, Sao chép liên kết", () => {
    const el = mount(<ProductDetailView {...props()} />);
    const share = el.querySelector('[aria-label="Chia sẻ"]')!;
    expect([...share.querySelectorAll("li")].map((li) => li.textContent)).toEqual(["Zalo", "Facebook", "Messenger", "Sao chép liên kết"]);
    expect(share.querySelector('a[href*="facebook.com/sharer"]')).not.toBeNull();
  });

  it("công suất khác là liên kết sang trang của nó, và có khối thiết bị đi kèm", () => {
    const el = mount(<ProductDetailView {...props()} />);
    expect(el.querySelector('a[href="/san-pham/ftkb35"]')?.textContent).toBe("1.5 HP");
    const acc = el.querySelector('[aria-label="Thiết bị đi kèm"]')!;
    expect(acc.textContent).toContain("RKB25ZVMV");
  });

  it("khối không có dữ liệu thì không vẽ", () => {
    const el = mount(<ProductDetailView {...props({ faqs: [] })} />);
    expect(text(el)).not.toContain("Câu hỏi thường gặp");
    expect(text(el)).not.toContain("Sản phẩm tương tự");
    expect(text(el)).not.toContain("Lắp đặt và dịch vụ");
  });
});
