import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Ô 05 (intro) và ô 07 (chữ "Làm mát cả nhà"): lề đi theo token, đo từ /rex (ô 4 và ô 6 của Rex):
// lề ngang và lề trên của pane chữ lớn là 65px (--pane-pad); lề dọc của pane chữ cao một màn là min(72px, 5vw) = 45 / 60 / 72 ở 900 / 1200 / 1440.
const css = readFileSync("shared/styles/rex.css", "utf8");

function rule(selector: string, query: string): string {
  const esc = query.replace(/[().<>=]/g, "\\$&");
  for (const m of css.matchAll(new RegExp(`^@media ${esc} \\{ (.*) \\}$`, "gm"))) if (m[1].includes(selector)) return m[1];
  return "";
}

describe("lề ô 05 và ô 07 theo token", () => {
  it("token lề khai báo một lần", () => {
    expect(css).toMatch(/--pane-pad:\s*4\.0625rem/);
    expect(css).toMatch(/--pane-pad-y:\s*min\(4\.5rem, 5vw\)/);
  });
  it("ô 07 từ pane2: lề dọc co theo bề ngang, lề ngang 65px (trước đó 24px ở 900 đến 1023)", () => {
    expect(rule(".system-story", "(width >= theme(--breakpoint-pane2))")).toContain("padding: var(--pane-pad-y) var(--pane-pad)");
  });
  it("ô 05: lề trên và trái của đoạn chữ là --pane-pad", () => {
    expect(rule(".intro-film__copy", "(width >= theme(--breakpoint-pane2))")).toContain("padding: var(--pane-pad) 1.5rem var(--film-reserve) var(--pane-pad)");
  });
  it("ô 05 và ô 07 dùng chung token cỡ chữ; khối chữ ô 07 rộng tối đa 30 lần cỡ chữ (Rex: 687px ở 1920)", () => {
    expect(css).toMatch(/--pane-text:\s*calc\(1rem \+ 0\.36vw\)/);
    expect(css).toMatch(/\.intro-film__text \{[^}]*font-size: var\(--pane-text\)/);
    expect(css).toMatch(/\.system-story__title, \[data-ui="rex"\] \.system-story__lead \{[^}]*font-size: var\(--pane-text\)/);
    expect(css).toMatch(/\.system-story__body \{[^}]*max-width: calc\(var\(--pane-text\) \* 30\)/);
    expect(css).not.toMatch(/calc\(1rem \+ 0\.36vw\);\s*line-height: 1\.3/);
  });
});
