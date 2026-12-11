import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";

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
  it("có 14 ô theo thứ tự của Rex và đúng một h1", () => {
    const el = mount();
    const labels = [...el.querySelectorAll("section")].map((s) => s.getAttribute("aria-label")!.slice(0, 2));
    expect(labels).toEqual(["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14"]);
    expect(el.querySelectorAll("h1")).toHaveLength(1);
  });

  it("hero có mốc cho header ẩn-rồi-trượt và chia ba cột 1 : 1.95 : 1 từ lg", () => {
    const hero = mount().querySelector("[data-hero-section]")!;
    expect(hero.className).toContain("lg:grid-cols-[1fr_1.95fr_1fr]");
    expect(hero.querySelectorAll("section")).toHaveLength(3);
  });

  it("các hàng đôi chia hai cột bằng nhau từ lg; dưới lg là một cột (không có lớp cột ở mặc định)", () => {
    const rows = [...mount().querySelectorAll("main > div")].filter((d) => !d.hasAttribute("data-hero-section"));
    expect(rows).toHaveLength(3);
    for (const r of rows) {
      expect(r.className).toContain("lg:grid-cols-2");
      expect(r.className).not.toMatch(/(^|\s)grid-cols-/);
    }
  });

  it("ô chữ không nền và dải mời dùng viền đứt, các pane khác có nền pane", () => {
    const secs = [...mount().querySelectorAll("section")];
    const bare = secs.filter((s) => s.className.includes("border-dashed")).map((s) => s.getAttribute("aria-label")!.slice(0, 2));
    expect(bare).toEqual(["09", "14"]);
    expect(secs.filter((s) => s.className.includes("bg-pane"))).toHaveLength(12);
  });
});
