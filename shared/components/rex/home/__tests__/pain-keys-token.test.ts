import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("shared/styles/rex.css", "utf8");
const body = css.slice(css.indexOf("/* Pane bàn phím luôn đen"));
const keyRules = css.split("\n").filter((l) => /pain-keys|logo-led/.test(l)).join("\n");

describe("pane bàn phím: toàn bộ số đo là token", () => {
  it("nền pane dùng chung --pane-black với ô 4", () => {
    expect(css).toMatch(/--pane-black: #070707/);
    expect(css).toMatch(/\.intro-film \{ --film-bg: var\(--pane-black\)/);
    expect(body).toMatch(/--key-board: var\(--pane-black\)/);
  });
  it("luật của pane và logo không có màu viết thẳng", () => {
    const rules = keyRules.replace(/\/\*.*?\*\//g, "");
    expect(rules.replace(/#(000|fff)\b/g, "")).not.toMatch(/#[0-9a-fA-F]{3,8}\b/); // #000 chỉ là mặt nạ alpha
    expect(rules).not.toMatch(/rgba?\(/);
  });
  it("có đủ token chính và tắt chuyển động khi giảm chuyển động", () => {
    for (const t of ["--key-h", "--key-text", "--led-blue", "--led-yellow", "--led-step", "--light-spill", "--pane-edge-hi"]) expect(css).toContain(t + ":");
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{[^\n]*pain-keys__key[^\n]*logo-led__glow/);
  });
});
