import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// ADR-0019: lưới pane của trang quảng bá. Ngưỡng và chiều cao là token trong rex.css; luật và trang không viết số.
// Số đo từ /rex: hai cột từ 900 (mốc 56rem), ba pane từ 1200 (mốc 75rem), hero cao min(100svh-12, max(672, 62,5vw)), ảnh nền intro cao 544.
const css = readFileSync("shared/styles/rex.css", "utf8");
const home = readFileSync("shared/components/rex/home/home-rex.tsx", "utf8");

function blocks(query: string, needle: string): string {
  const esc = query.replace(/[().<>=]/g, "\\$&");
  const out: string[] = [];
  for (const m of css.matchAll(new RegExp(`@media ${esc} \\{\\n([\\s\\S]*?)\\n\\}\\n`, "g"))) if (m[1].includes(needle)) out.push(m[1]);
  for (const m of css.matchAll(new RegExp(`^@media ${esc} \\{ (.*) \\}$`, "gm"))) if (m[1].includes(needle)) out.push(m[1]);
  return out.join("\n");
}

describe("token lưới pane", () => {
  it("ba ngưỡng khai báo trong @theme", () => {
    expect(css).toMatch(/--breakpoint-pane2:\s*56rem/);
    expect(css).toMatch(/--breakpoint-pane3:\s*75rem/);
    expect(css).toMatch(/--breakpoint-wide:\s*100rem/);
  });
  it("chiều cao khai báo một lần: pane đầy màn, hero, ảnh nền intro", () => {
    expect(css.match(/calc\(100svh - 12px\)/g)).toHaveLength(1);
    expect(css).toMatch(/--hero-h:\s*min\(var\(--pane-fill\), max\(var\(--hero-h-min\), var\(--hero-h-ratio\)\)\)/);
    expect(css).toMatch(/--hero-h-min:\s*672px/);
    expect(css).toMatch(/--hero-h-ratio:\s*62\.5vw/);
    expect(css).toMatch(/--film-stage-h-max:\s*544px/);
    expect(css).toMatch(/--film-reserve:\s*clamp\(7\.7rem/);
  });
});

describe("hero và hàng đôi đi theo token", () => {
  it("hai cột ở pane2, ba pane ở pane3, cao theo --hero-h", () => {
    expect(blocks("(width >= theme(--breakpoint-pane2))", ".hero-grid")).toContain("grid-template-rows: minmax(var(--hero-h), auto) auto");
    const p3 = blocks("(width >= theme(--breakpoint-pane3))", ".hero-grid");
    expect(p3).toContain("minmax(0, 1.95fr) minmax(0, 1fr)");
    expect(p3).toContain("min-height: var(--hero-h)");
  });
  it("cột phải hẹp (pane3 tới wide): lề 1.5rem, dòng liên hệ xuống dòng", () => {
    const b = blocks("(width >= theme(--breakpoint-pane3)) and (width < theme(--breakpoint-wide))", ".hero-side");
    expect(b).toMatch(/\.hero-side > \.word-reel \{[^}]*padding: 2\.5rem 1\.5rem/);
    expect(b).toMatch(/\.contact-pane \{ --reel-pl: 1\.5rem/);
    expect(b).toMatch(/\.contact-pane__link \{[^}]*flex-wrap: wrap/);
  });
  it("hàng đôi, ô trống, ô cao một màn, ảnh nền intro dùng token", () => {
    expect(blocks("(width >= theme(--breakpoint-pane2))", ".system-story")).toContain("min-height: var(--pane-fill)");
    expect(blocks("(width >= theme(--breakpoint-pane2))", ".pane-empty")).toContain("min-height: var(--pane-fill)");
    expect(blocks("(width >= theme(--breakpoint-pane2))", ".intro-film__copy")).toContain("min-height: var(--pane-fill)");
    expect(blocks("(width >= theme(--breakpoint-pane2))", ".intro-film__copy")).toContain("var(--film-reserve)");
    expect(blocks("(width >= theme(--breakpoint-pane2))", ".intro-film__stage")).toContain("height: min(var(--film-stage-h-max), var(--film-stage-h-ratio))");
  });
  it("home-rex.tsx không viết ngưỡng hay chiều cao tuỳ ý", () => {
    expect(home).not.toMatch(/min-\[\d/);
    expect(home).not.toMatch(/min-h-\[/);
    expect(home).toContain("pane2:grid-cols-2");
    expect(home).not.toContain("lg:grid-cols-2");
  });
});
