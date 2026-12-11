import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({ default: (p: { src: string }) => <img alt="" src={p.src} /> }));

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
  it("có 14 ô theo thứ tự của Rex (ô 01 là pane chữ thật, ô 02 là cửa sổ báo giá, không phải section) và đúng một h1", () => {
    const el = mount();
    const labels = [...el.querySelectorAll("section")].map((s) => s.getAttribute("aria-label")?.slice(0, 2) ?? "01");
    expect(labels).toEqual(["01", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14"]);
    expect(el.querySelectorAll("h1")).toHaveLength(1);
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

  it("ô 02: cửa sổ báo giá có nhãn ví dụ, bảng đúng ngữ nghĩa, tổng khớp các dòng, không có dock", () => {
    const el = mount();
    const win = el.querySelector(".stage-win")!;
    expect(win.textContent).toContain("Ví dụ minh hoạ");
    expect([...win.querySelectorAll("thead th")].map((t) => t.textContent)).toEqual(["Hạng mục", "Thiết bị", "Vật tư", "Nhân công"]);
    const num = (r: Element) => [...r.querySelectorAll("td")].map((c) => Number(c.textContent));
    const rows = [...win.querySelectorAll("tbody tr")].map(num);
    const total = num(win.querySelector("tfoot tr")!);
    expect(total).toEqual([0, 1, 2].map((i) => rows.reduce((s, r) => s + r[i], 0)));
    expect(win.querySelector("svg[role=img]")).toBeTruthy();
    expect(win.textContent).toContain("BÓC_TÁCH");
    expect(win.querySelectorAll(".stage-pipe").length).toBeGreaterThan(0);
    expect(el.textContent).not.toMatch(/dock/i);
  });

  it("ô chữ không nền và dải mời dùng viền đứt, các pane khác có nền pane", () => {
    const secs = [...mount().querySelectorAll("section")];
    const bare = secs.filter((s) => s.className.includes("border-dashed")).map((s) => s.getAttribute("aria-label")!.slice(0, 2));
    expect(bare).toEqual(["09", "14"]);
    expect(secs.filter((s) => s.className.includes("bg-pane"))).toHaveLength(11);
  });
});
