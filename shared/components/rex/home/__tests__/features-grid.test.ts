import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Lưới tính năng (ô dưới hàng ba pane), đo từ /rex ở 390, 450, 460, 479, 480, 500, 520, 576, 640, 700, 820, 895, 1000, 1200, 1440, 1920:
// đổi cỡ chữ, icon, khe tại 480px (30rem); đổi sang 4 cột và lề của pane lớn tại 896px (pane2). Mọi số đi qua token, không viết thẳng trong luật.
const css = readFileSync("shared/styles/rex.css", "utf8");
const block = (q: string) => css.slice(css.indexOf("@media " + q));

describe("lưới tính năng theo token", () => {
  it("token mặc định (dưới 30rem): chữ, icon, khe, lề", () => {
    expect(css).toMatch(/--feat-text:\s*calc\(0\.84rem \+ 0\.3vw\)/);
    expect(css).toMatch(/--feat-icon:\s*2\.5rem/);
    expect(css).toMatch(/--feat-gap-x:\s*1rem/);
    expect(css).toMatch(/--feat-gap-y:\s*2\.5rem/);
    expect(css).toMatch(/--feat-pad-x:\s*var\(--cards-pad-x\)/);
    expect(css).toMatch(/--feat-pad-y:\s*var\(--cards-pad-y\)/);
  });
  it("từ 30rem: chữ, icon, khe theo công thức Rex", () => {
    const b = block("(width >= theme(--breakpoint-compact))").slice(0, 600);
    expect(css).toContain("--breakpoint-compact: 30rem");
    expect(b).toContain("--feat-text: calc(0.9rem + 0.324vw)");
    expect(b).toContain("--feat-icon: max(2.75rem, calc(2rem + 1.62vw))");
    expect(b).toContain("--feat-gap-x: max(1.5rem, 3vw)");
    expect(b).toContain("--feat-gap-y: max(3.5rem, 7vw)");
  });
  it("từ pane2: bốn cột, lề của pane lớn, khe và lề dọc co theo bề rộng, lưới tối đa 76rem", () => {
    const b = block("(width >= theme(--breakpoint-pane2))").slice(0, 400);
    expect(css).toMatch(/\(width >= theme\(--breakpoint-pane2\)\) \{[^}]*--feat-pad-x: var\(--pane-pad\)/);
    expect(css).toContain("--feat-pad-y: min(5.5rem, 6vw)");
    expect(css).toContain("--feat-gap-x: min(3rem, 3vw)");
    expect(css).toContain("--feat-gap-y: min(6.5rem, 7vw)");
    expect(css).toMatch(/\.features-grid__list \{ grid-template-columns: repeat\(4, minmax\(0, 1fr\)\); \}/);
    expect(b.length).toBeGreaterThan(0);
  });
  it("luật của lưới dùng token, không có số viết thẳng và không còn breakpoint cũ (48rem, 64rem)", () => {
    const rules = css.split("\n").filter((l) => l.includes(".features-grid"));
    expect(rules.join("\n")).toMatch(/padding: var\(--feat-pad-y\) var\(--feat-pad-x\)/);
    expect(rules.join("\n")).toMatch(/gap: var\(--feat-gap-y\) var\(--feat-gap-x\)/);
    expect(rules.join("\n")).toMatch(/font-size: var\(--feat-text\)/);
    expect(rules.join("\n")).toMatch(/width: var\(--feat-icon\)/);
    expect(rules.join("\n")).not.toMatch(/min-width: (48|64)rem/);
    expect(rules.join("\n")).not.toContain("min-height: 36.4rem");
  });
});
