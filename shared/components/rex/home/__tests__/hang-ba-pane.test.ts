import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Hàng ba pane (ô 06 mới), đo từ /rex ở 820, 900, 1024, 1200, 1440, 1920 (design-system/adr/0019, phần bổ sung):
// ba cột bằng nhau từ 900 (pane2); lề ngang min(64px, 3.5vw), lề dọc max(40px, 4vw); hình cao min(16.8vw, 16.5rem); chữ dùng --pane-text.
const css = readFileSync("shared/styles/rex.css", "utf8");

function rule(selector: string, query: string): string {
  const esc = query.replace(/[().<>=]/g, "\\$&");
  for (const m of css.matchAll(new RegExp(`^@media ${esc} \\{ (.*) \\}$`, "gm"))) if (m[1].includes(selector)) return m[1];
  return "";
}

describe("hàng ba pane theo token", () => {
  it("token hàng ba pane: mặc định cho điện thoại, công thức Rex từ pane2", () => {
    expect(css).toMatch(/--cards-pad-x:\s*1\.5rem/);
    expect(css).toMatch(/--cards-pad-y:\s*2\.5rem/);
    expect(css).toMatch(/--cards-media-h:\s*9\.5rem/);
    const p2 = rule("--cards-pad-x", "(width >= theme(--breakpoint-pane2))");
    expect(p2).toContain("--cards-pad-x: min(4rem, 3.5vw)");
    expect(p2).toContain("--cards-pad-y: max(2.5rem, 4vw)");
    expect(p2).toContain("--cards-media-h: min(16.8vw, 16.5rem)");
  });
  it("từ 36rem đến pane2: pane xếp ngang, hình nửa trái, chữ nửa phải, chiều cao theo token (đo từ Rex ở 600 / 820 / 895)", () => {
    const q = "(width >= theme(--breakpoint-cards)) and (width < theme(--breakpoint-pane2))";
    expect(css).toContain("--breakpoint-cards: 36rem");
    expect(css).toMatch(/--cards-row-h: clamp\(12rem, 31vw, 16\.75rem\)/);
    const m = css.slice(css.indexOf("@media " + q));
    expect(m.slice(0, 700)).toMatch(/\.tiles \{ flex-direction: row; \}[\s\S]*\.tiles__media \{ flex: 0 0 50%; height: var\(--cards-row-h\)/);
  });
  it("ba cột bằng nhau từ pane2", () => {
    expect(rule(".tiles-row", "(width >= theme(--breakpoint-pane2))")).toContain("grid-template-columns: repeat(3, minmax(0, 1fr))");
  });
  it("hình cao = lề dọc + --cards-media-h, chữ ở dưới đi theo --pane-text và lề của token", () => {
    expect(css).toMatch(/\.tiles__media \{[^}]*height: calc\(var\(--cards-pad-y\) \+ var\(--cards-media-h\)\)/);
    expect(css).toMatch(/\.tiles__body \{[^}]*padding: 0 var\(--cards-pad-x\) var\(--cards-pad-y\)[^}]*font-size: var\(--pane-text\)/);
  });
  it("nút (xem ảnh, tạm dừng) ở góc phải dưới của pane theo token đo từ Rex: 28px, icon 15px, cách mép clamp(14px, 1.6vw, 22px)", () => {
    expect(css).toMatch(/--cards-btn:\s*1\.75rem/);
    expect(css).toMatch(/--cards-btn-icon:\s*0\.9375rem/);
    expect(css).toMatch(/--cards-btn-inset:\s*clamp\(14px, 1\.6vw, 22px\)/);
    expect(css).toMatch(/\.tiles__pause, \[data-ui="rex"\] \.tiles__all summary \{[^}]*bottom: var\(--cards-btn-inset\)/);
    expect(css).toMatch(/\.tiles__pause \{ right: var\(--cards-btn-inset\)/);
    expect(css).not.toMatch(/\.tiles__(pause|all summary)[^{]*\{[^}]*top: 0\.75rem/);
  });
  it("ô trống và ô 07 dưới pane2 theo Rex: pane hình nửa màn rồi vuông từ 40rem (tối đa một màn), pane chữ lề bằng lề hàng ba pane", () => {
    expect(css).toContain("--breakpoint-visual: 40rem");
    expect(css).toMatch(/--pane-half:\s*calc\(\(100svh - 12px\) \/ 2\)/);
    expect(css).toMatch(/\.pane-empty \{ min-height: var\(--pane-half\); \}/);
    expect(css).toMatch(/\(width >= theme\(--breakpoint-visual\)\) and \(width < theme\(--breakpoint-pane2\)\) \{ \[data-ui="rex"\] \.pane-empty \{ aspect-ratio: 1; min-height: 0; max-height: var\(--pane-fill\); \}/);
    expect(css).toMatch(/\.system-story \{[^}]*padding: var\(--cards-pad-y\) var\(--cards-pad-x\)/);
  });
  it("không còn khối cũ: chồng ba dải, tiêu đề đè lên canvas", () => {
    expect(css).not.toContain(".tiles-stack");
    expect(css).not.toContain(".tiles__head");
    expect(css).not.toContain("--pane-third");
  });
});
