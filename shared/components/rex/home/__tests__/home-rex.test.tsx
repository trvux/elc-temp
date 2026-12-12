import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({ default: (p: { src: string; alt?: string }) => <img alt={p.alt ?? ""} src={p.src} /> }));

import { ContactProvider } from "@/shared/providers/contact-provider";
import { HomeRex } from "../home-rex";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLElement | undefined;
function mount(): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(<HomeRex />));
  return host;
}
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

// Khung rỗng của trang chủ (elc-temp#115), đo từ /rex. Nội dung từng pane điền sau theo IA.
describe("khung trang chủ giao diện mới", () => {
  it("đủ ô theo thứ tự của Rex: ô 01 (pane chữ) và ô 04 (giới thiệu) là thật, ô 02 là cửa sổ báo giá, các ô còn lại là khung rỗng; đúng một h1", () => {
    const el = mount();
    const secs = [...el.querySelectorAll("section")];
    expect(secs.filter((s) => !s.getAttribute("aria-label")).map((s) => s.className.split(" ")[0])).toEqual(["hero-pitch", "intro-film", "tiles", "tiles", "tiles", "system-story", "features-grid"]);
    const labels = secs.map((s) => s.getAttribute("aria-label")?.slice(0, 2)).filter(Boolean);
    expect(labels).toEqual(["03", "08", "09", "10", "11", "12", "13", "15"]); // ô 04 (liên hệ) chỉ có khi có dữ liệu liên hệ
    expect(el.querySelectorAll("h1")).toHaveLength(1);
  });

  it("ô 03: câu cố định + danh sách chữ chạy (ẩn với trình đọc màn hình), một câu đầy đủ cho trình đọc", () => {
    const el = mount();
    const reel = el.querySelector(".word-reel")!;
    expect(reel.querySelector("h2.sr-only")?.textContent).toContain("biệt thự, nhà ở cao cấp, văn phòng");
    expect(reel.querySelector(".word-reel__group")?.getAttribute("aria-hidden")).toBe("true");
    const rows = [...reel.querySelectorAll<HTMLElement>(".word-reel__row")];
    expect(rows).toHaveLength(10);
    expect(reel.querySelector("h2.sr-only")?.textContent).toContain("mọi hạng mục HVAC");
    expect(rows.find((r) => r.style.getPropertyValue("--k") === "0")?.textContent).toBe("biệt thự.");
    expect(el.querySelector(".contact-pane")).toBeNull(); // không có dữ liệu liên hệ: không vẽ ô 04
  });

  it("ô 04: có dữ liệu liên hệ thì thành một pane riêng dưới ô 03, mỗi kênh đang bật một dòng logo + tên + giá trị, theo thứ tự Zalo, điện thoại, ...", () => {
    host = document.createElement("div");
    document.body.appendChild(host);
    root = createRoot(host);
    const c = (id: string, type: string, label: string | null, href: string, isActive = true) => ({ id, type, label, value: href.replace(/^\D+/, "").replace(/^.*\//, ""), isActive, orderIndex: 0, href, isExternal: type !== "phone" && type !== "email" });
    act(() => root!.render(<ContactProvider contacts={[c("1", "phone", "Số điện thoại", "tel:0789978898"), c("2", "zalo", "Zalo", "https://zalo.me/0789978898"), c("3", "tiktok", null, "https://tiktok.com/x", false)]}><HomeRex /></ContactProvider>));
    const chips = [...host.querySelectorAll(".contact-pane__link")];
    expect(chips.map((a) => a.textContent)).toEqual(["Zalo0789 978 898", "Gọi điện0789 978 898"]);
    expect(chips[0].getAttribute("rel")).toContain("noopener");
    expect(chips[0].querySelector("img")?.getAttribute("src")).toBe("/images/home/brand/zalo.png");
    expect(chips[1].getAttribute("href")).toBe("tel:0789978898");
  });

  it("ô 04: đoạn giới thiệu hai tông và ba ảnh film luôn tối (rộng, vừa, vuông), chỉ một ảnh có chữ thay thế", () => {
    const el = mount();
    const film = el.querySelector(".intro-film")!;
    expect(film.querySelector("p")?.textContent).toContain("Không khí dễ chịu bắt đầu từ bản vẽ");
    const imgs = [...film.querySelectorAll("img")];
    expect(imgs.map((i) => i.getAttribute("src"))).toEqual([
      "/images/home/film-wide-dark.webp", "/images/home/film-mid-dark.webp", "/images/home/film-sq-dark.webp",
    ]);
    expect(imgs.filter((i) => i.getAttribute("alt"))).toHaveLength(1);
  });

  it("hero có mốc cho header ẩn-rồi-trượt và chia ba cột (pane chữ max(392px, 25%)) từ lg", () => {
    const hero = mount().querySelector("[data-hero-section]")!;
    expect(hero.className).toContain("hero-grid");
    expect(hero.children).toHaveLength(3);
  });

  it("các hàng đôi chia hai cột bằng nhau từ lg; dưới lg là một cột (không có lớp cột ở mặc định)", () => {
    const rows = [...mount().querySelectorAll("main > div")].filter((d) => !d.hasAttribute("data-hero-section"));
    expect(rows).toHaveLength(3);
    for (const r of rows) {
      expect(r.className).toContain("lg:grid-cols-2");
      expect(r.className).not.toMatch(/(^|\s)grid-cols-/);
    }
  });

  it("pane chữ hero: tiêu đề hai tông, hai nút trỏ đúng, bốn hệ thống là liên kết có tên", () => {
    const el = mount();
    const h1 = el.querySelector("h1")!;
    expect(h1.textContent).toContain("Điện máy ELC.");
    expect(h1.querySelector(".hero-pitch__lead")?.textContent).toContain("từ bản vẽ đến bàn giao");
    expect(el.querySelector("a[href='/form']")?.textContent).toBe("Gửi bản vẽ");
    expect(el.querySelector("a[href='/du-an']")?.textContent).toBe("Dự án");
    const sys = [...el.querySelectorAll(".hero-pitch__systems a")];
    expect(sys).toHaveLength(4);
    expect(sys.every((a) => a.getAttribute("aria-label") && a.getAttribute("href")?.startsWith("/"))).toBe(true);
  });

  it("ô 02: ảnh nền của video là khung đầu (khung cuối cho người giảm chuyển động), khổ dọc/ngang x sáng/tối, một ảnh có chữ thay thế, chưa chạy video khi chưa biết giảm chuyển động, không bảng, không tiền, không dock", () => {
    const el = mount();
    const stage = el.querySelector(".hero-stage")!;
    const imgs = [...stage.querySelectorAll("img")];
    expect(imgs.map((i) => i.getAttribute("src"))).toEqual([
      "/images/home/o02-start-port-light.webp", "/images/home/o02-start-wide-light.webp", "/images/home/o02-start-port-dark.webp", "/images/home/o02-start-wide-dark.webp",
    ]);
    expect(imgs.filter((i) => i.getAttribute("alt"))).toHaveLength(1);
    expect(stage.querySelector("table")).toBeNull();
    expect([...stage.querySelectorAll("picture source")].map((x) => x.getAttribute("media"))).toEqual(Array(4).fill("(prefers-reduced-motion: reduce)"));
    expect(el.textContent).not.toMatch(/triệu|dock/i);
  });

  it("trang chủ dùng bộ bề mặt quảng bá (data-surface=marketing) để token nền ngoài và pane đúng như /rex", () => {
    expect(mount().querySelector("main")?.getAttribute("data-surface")).toBe("marketing");
  });

  it("ô 07: pane chữ như local-card của /rex: tiêu đề, đoạn dẫn, hai điểm có icon, ghi chú sau bàn giao có liên kết", () => {
    const el = mount();
    const story = el.querySelector(".system-story")!;
    expect(story.querySelector("h2")?.textContent).toBe("Làm mát cả nhà, không chỉ một phòng.");
    expect([...story.querySelectorAll("h3")].map((h) => h.textContent)).toEqual(["Gọn bên ngoài, thoải mái bên trong", "Đóng cửa, không khí vẫn mới"]);
    expect(story.querySelectorAll(".system-story__item svg.sys-icon")).toHaveLength(2);
    expect(story.querySelectorAll(".sys-icon__pulse, .sys-icon__flow")).toHaveLength(6);
    expect(story.querySelector(".system-story__note a")?.getAttribute("href")).toBe("/dich-vu");
  });

  it("chữ trang chủ theo voice.md: ELC xưng ELC, gọi khách là bạn, không dùng EPC hay chúng tôi", () => {
    const text = mount().textContent!;
    expect(text).not.toMatch(/chúng tôi|quý khách|EPC/i);
  });

  it("ô 14: lưới 8 điều ELC làm từ khảo sát tới sau bàn giao, mỗi ô một icon, tên và một câu, không hứa số liệu", () => {
    const grid = mount().querySelector(".features-grid")!;
    const items = [...grid.querySelectorAll("li")];
    expect(items).toHaveLength(8);
    expect(items.every((li) => li.querySelector("svg") && li.querySelector("h3") && li.querySelector("p"))).toBe(true);
    expect(items[0].querySelector("h3")?.textContent).toBe("Khảo sát tận nơi");
    expect(items[7].querySelector("h3")?.textContent).toBe("Đổi mới, thuê máy");
    expect(grid.textContent).not.toMatch(/\d+\s*(%|giờ|ngày|năm|tháng)|tiết kiệm|tốn điện/i);
  });

  it("ô 06: ba ô theo hệ thống, mỗi ô một tên nhóm và một khung vẽ; ảnh thật nằm trong lưới đóng, tải lười", () => {
    const made = vi.fn();
    vi.stubGlobal("IntersectionObserver", class { observe() {} disconnect() {} });
    vi.stubGlobal("Image", class { constructor() { made(); } });
    try {
      const panes = [...mount().querySelectorAll(".tiles")];
      expect(panes.map((p) => p.querySelector("h2")?.textContent)).toEqual(["Điều hòa", "Khí tươi", "Nhà hoàn thiện"]);
      expect(panes.every((p) => p.querySelector("canvas")?.getAttribute("aria-label"))).toBe(true);
      expect(panes.every((p) => !p.querySelector("details")?.open)).toBe(true);
      const imgs = panes.flatMap((p) => [...p.querySelectorAll("img")]);
      expect(imgs.every((i) => i.closest("details") && i.getAttribute("loading") === "lazy" && i.getAttribute("width") && i.getAttribute("height"))).toBe(true);
      expect(made).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("ô 06: ảnh nào cũng có alt riêng, mô tả được ảnh", () => {
    const alts = [...mount().querySelectorAll(".tiles img")].map((i) => i.getAttribute("alt") ?? "");
    expect(alts.length).toBeGreaterThan(100);
    expect(alts.filter((a) => a.length < 25)).toEqual([]);
    expect(new Set(alts).size).toBe(alts.length);
    expect(alts.filter((a) => /máy lạnh trung tâm/i.test(a))).toEqual([]); // không tranh từ khóa của trang dịch vụ
  });

  it("ô 06: từ khóa là link nội bộ về trang sở hữu, không nằm trong tiêu đề", () => {
    const panes = [...mount().querySelectorAll(".tiles")];
    const links = panes.map((p) => [...p.querySelectorAll<HTMLAnchorElement>(".tiles__head a")].map((a) => [a.textContent, a.getAttribute("href")]));
    expect(links).toEqual([
      [["Máy lạnh trung tâm VRV", "/dich-vu/dieu-hoa-trung-tam"], ["âm trần", "/san-pham/may-lanh-am-tran-da-huong-thoi"], ["giấu trần", "/san-pham/may-lanh-giau-tran-noi-ong-gio"]],
      [["Cấp gió tươi thu hồi nhiệt", "/dich-vu/he-thong-cap-gio-tuoi-thu-hoi-nhiet"]],
      [["Xem dự án", "/du-an"]],
    ]);
  });

  it("ô 06: mỗi dải ảnh có nút tạm dừng riêng", () => {
    const buttons = [...mount().querySelectorAll<HTMLButtonElement>(".tiles button")];
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(["Tạm dừng", "Tạm dừng", "Tạm dừng"]);
    act(() => { buttons[1].click(); });
    expect(buttons.map((b) => b.getAttribute("aria-label"))).toEqual(["Tạm dừng", "Cho chạy", "Tạm dừng"]);
  });

  it("ô chữ không nền và dải mời dùng viền đứt, các pane khác có nền pane", () => {
    const secs = [...mount().querySelectorAll("section")];
    const bare = secs.filter((s) => s.className.includes("border-dashed")).map((s) => s.getAttribute("aria-label")!.slice(0, 2));
    expect(bare).toEqual(["10", "15"]);
    expect(secs.filter((s) => s.className.includes("bg-pane"))).toHaveLength(12); // ô 07 cũng là pane bg-pane
  });
});
