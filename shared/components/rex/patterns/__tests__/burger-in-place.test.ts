import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Lỗi đã đo ngày 13/12/2026 (390px): nút Mở ở thanh có hai vạch y=25 và y=32, nút Đóng trong lớp menu có hai vạch y=21 và y=28,
// nên lúc lớp menu hiện lên thấy bốn vạch lệch nhau 4px (nhìn như ba gạch). Rex dùng một nút, hai vạch xoay tại chỗ.
const css = readFileSync("shared/styles/rex.css", "utf8");
const nav = readFileSync("shared/components/rex/patterns/mobile-nav.tsx", "utf8");

describe("nút ☰ và X trùng vị trí", () => {
  it("nút Đóng căn tâm theo --header-h, đúng chỗ nút Mở của thanh", () => {
    expect(css).toMatch(/\[data-mobile-menu-close\] \{ top: calc\(\(var\(--header-h\) - 2rem\) \/ 2\); \}/);
  });
  it("mobile-nav không đặt top riêng cho nút Đóng (để token quyết định)", () => {
    const close = nav.match(/<SheetClose[^>]*data-mobile-menu-close[^>]*>/)![0];
    expect(close).not.toMatch(/\btop-\d/);
    expect(close).toMatch(/right-4/);
  });
  it("ngăn con: nút Quay lại nằm ở hàng đầu thay logo (cùng hàng với X), không còn trong ngăn trượt", () => {
    const head = nav.slice(nav.indexOf("Hàng đầu:"), nav.indexOf("<SheetTitle"));
    expect(head).toMatch(/aria-label=\{`Quay lại, /);
    expect(head).toMatch(/<Logo \/>/);
    const panel = nav.slice(nav.indexOf('<div inert={!sub}'));
    expect(panel).not.toMatch(/ChevronLeft/);
  });
});
