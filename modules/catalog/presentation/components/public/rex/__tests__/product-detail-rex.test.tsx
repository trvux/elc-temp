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
    expect(text(el)).toMatch(/Giá máy\s*9\.343\.000/);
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

  it("mức 1: cột thông tin có giá và dòng công suất, diện tích ngay cạnh tên máy", () => {
    const p = props();
    p.attributeGroups = [...p.attributeGroups, { label: null, rows: [av("4", "pham_vi_lam_lanh", "Phạm vi làm lạnh", "Dưới 15 m2 (Từ 30 đến 45 m3)")] }] as never;
    const column = mount(<ProductDetailView {...p} />).querySelector("h1")!.closest("[data-column]")!;
    const fit = column.querySelector('[aria-label="Công suất và diện tích phù hợp"]')!;
    expect(fit.textContent).toContain("9200 BTU/h");
    expect(fit.textContent).toContain("Công suất");
    expect(fit.textContent).toContain("Phòng");
    expect(fit.textContent).toContain("Dưới 15 m²");
    expect(fit.textContent).not.toContain("m3");
    expect(column.textContent).toContain("Giá");
  });

  it("mức 1 chia hai ô: ô chọn máy (tên, công suất) và ô mua (giá, nút)", () => {
    const el = mount(<ProductDetailView {...props()} />);
    const pick = el.querySelector("h1")!.closest(".bg-card")!;
    for (const t of ["9200 BTU/h", "1.5 HP"]) expect(pick.textContent).toContain(t);
    expect(pick.textContent).not.toContain("9.343.000");
    const buy = el.querySelector('[data-pane="gia"]')!;
    for (const t of ["Giá máy", "9.343.000đ", "Gửi bản vẽ"]) expect(buy.textContent).toContain(t);
  });

  it("ô mức 1: tên → mã → công suất chọn → giá; không lặp dòng hãng, giá viết liền", () => {
    const column = mount(<ProductDetailView {...props()} />).querySelector("h1")!.closest("[data-column]")!;
    const t = column.textContent ?? "";
    const at = ["FTKB25ZVMV / RKB25ZVMV", "1.5 HP", "9.343.000đ"].map((x) => t.indexOf(x));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    expect(t).not.toContain("Daikin · Máy lạnh treo tường");
  });

  it("công suất ghi cả ngựa, lấy từ thuộc tính HP đã nhập; không có thì không tự tính", () => {
    const fit = () => document.querySelector('[aria-label="Công suất và diện tích phù hợp"]')!.textContent ?? "";
    mount(<ProductDetailView {...props()} />);
    expect(fit()).not.toContain("ngựa");
    act(() => root!.unmount());
    document.body.innerHTML = "";
    const p = props();
    p.attributeGroups = [...p.attributeGroups, { label: null, rows: [av("5", "phan_khuc_hp", "Phân khúc công suất (HP)", "1.5 HP")] }] as never;
    mount(<ProductDetailView {...p} />);
    expect(fit()).toContain("1.5 ngựa · 9200 BTU/h");
    expect(fit()).not.toContain("kW");
  });

  it("nút sao chép mã model chép đúng mã", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    const el = mount(<ProductDetailView {...props()} />);
    const btn = el.querySelector('button[aria-label="Sao chép mã model"]') as HTMLButtonElement;
    await act(async () => btn.click());
    expect(writeText).toHaveBeenCalledWith("FTKB25ZVMV / RKB25ZVMV");
    expect(el.querySelector('button[aria-label="Đã sao chép mã model"]')).not.toBeNull();
  });

  it("mức 2: Mua và nhận máy nói công lắp, giao hàng, bảo hành, đổi trả theo đúng hãng của máy", () => {
    const p = props();
    (p.product as { brand: { name: string; warrantyPolicy?: string } }).brand = { name: "Menred", warrantyPolicy: "Bảo hành 24 tháng." };
    const el = mount(<ProductDetailView {...p} />);
    const buy = el.querySelector('[data-pane="mua-nhan-may"]')!;
    expect(buy.querySelectorAll('[role="listitem"]')).toHaveLength(4);
    for (const line of ["Công lắp đặt", "Chưa gồm trong giá", "Miễn phí khu vực gần ELC trong TP.HCM", "điều kiện của hãng Menred", "Bảo hành 24 tháng.", "Hãng quyết định"]) expect(buy.textContent).toContain(line);
    expect(buy.textContent).not.toContain("Daikin");
  });

  it("thứ tự theo mức: mua và nhận máy → thông số → mô tả → chia sẻ", () => {
    const t = text(mount(<ProductDetailView {...props()} />));
    const at = ["Mua và nhận máy", "Thông số đầy đủ", "Mô tả chi tiết", "Chia sẻ"].map((s) => t.indexOf(s));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((x, y) => x - y)).toEqual(at);
  });

  it("thông số là bảng thật: có caption và th theo hàng", () => {
    const el = mount(<ProductDetailView {...props()} />);
    expect(el.querySelectorAll("table caption").length).toBeGreaterThan(0);
    expect(el.querySelector('th[scope="row"]')?.textContent).toBe("Mã dàn lạnh");
    expect(text(el).split("Mã dàn nóng")).toHaveLength(2);
  });

  it("câu hỏi là accordion, câu trả lời vẫn nằm trong HTML khi đóng", () => {
    const el = mount(<ProductDetailView {...props()} />);
    const trigger = el.querySelector('[data-slot="accordion-trigger"]')!;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(text(el)).toContain("Có, theo hãng.");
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

  it("nói rõ giá gồm gì và chưa gồm gì; không có giá thì không nói", () => {
    const rows = (el: HTMLElement) => [...el.querySelectorAll('[aria-label="Giá gồm gì"] > div')].map((d) => d.textContent);
    expect(rows(mount(<ProductDetailView {...props()} />))).toEqual(["Gồmmáy, VAT", "Chưa gồmlắp đặt, vật tư, giao hàng"]);
    const p = props();
    (p.product as { variants: { displayPrice: number }[] }).variants.forEach((v) => (v.displayPrice = 0));
    act(() => root!.unmount());
    document.body.innerHTML = "";
    expect(rows(mount(<ProductDetailView {...p} />))).toEqual([]);
  });

  it("Zalo là nút chính, đứng trước Gửi bản vẽ", () => {
    const pane = mount(<ProductDetailView {...props()} />).querySelector('[data-pane="gia"]')!;
    const [first, second] = [...pane.querySelectorAll("a")];
    expect(first.textContent).toBe("Nhắn Zalo hỏi giá lắp");
    expect(first.className).toContain("bg-primary");
    expect(second.textContent).toBe("Gửi bản vẽ");
    expect(second.className).toContain("bg-secondary");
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

  it("chép liên kết xong thì nút đổi sang trạng thái đã chép", async () => {
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    const el = mount(<ProductDetailView {...props()} />);
    const btn = [...el.querySelectorAll("button")].find((b) => b.textContent === "Sao chép liên kết")!;
    await act(async () => btn.click());
    expect(btn.textContent).toBe("Đã sao chép");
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
