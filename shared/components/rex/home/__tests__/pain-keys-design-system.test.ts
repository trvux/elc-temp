import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Chốt chặn tự động cho pane bàn phím (check-* của v2 không quét shared/). Nguồn luật: design-system/rules/{a11y-contrast,interaction-motion}.md.
const css = readFileSync("shared/styles/rex.css", "utf8");
const tok = (name: string) => css.match(new RegExp(`--${name}:\\s*([^;]+);`))![1].trim();

const lin = (c: number) => ((c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = ([r, g, b]: number[]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: number[], b: number[], x: number) => a.map((v, i) => v * x + b[i] * (1 - x));

describe("pane bàn phím theo design-system", () => {
  it("chữ phím tắt đạt tương phản 4,5 : 1 (đo từ token, ca xấu nhất là mặt phím sáng nhất)", () => {
    const pane = hex(tok("pane-black"));
    const dim = parseFloat(tok("key-dim"));
    const textAlpha = parseFloat(tok("key-text-color").match(/rgba\(255, 255, 255, ([\d.]+)\)/)![1]);
    for (const face of [tok("key-face-a"), tok("key-face-b")].map(hex)) {
      const text = mix([255, 255, 255], face, textAlpha);
      const t = lum(mix(text, pane, dim));
      const b = lum(mix(face, pane, dim));
      expect((Math.max(t, b) + 0.05) / (Math.min(t, b) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("rìa pane chỉ mờ một dải mảnh (không dùng mặt nạ elip làm mờ cả vùng chữ)", () => {
    expect(css).toMatch(/--key-fade: 0\.75rem/);
    expect(css).not.toMatch(/mask-image: radial-gradient\(ellipse/);
  });

  it("thời lượng của phản hồi (hover, nhấn, bật LED) lấy từ token --dur-*", () => {
    expect(tok("key-hover")).toBe("var(--dur-base)");
    expect(tok("key-press-in")).toBe("var(--dur-fast)");
    expect(tok("led-on-dur")).toBe("var(--dur-reveal)");
    expect(tok("led-step")).toMatch(/^40ms/);
  });

  it("hover chỉ trong @media (hover: hover) và mỗi phần tử chỉ đổi một việc", () => {
    const hoverBlock = css.split("\n").find((l) => l.startsWith("@media (hover: hover)") && l.includes("pain-keys__key:hover"))!;
    const outside = css.replace(hoverBlock, "");
    expect(outside).not.toMatch(/pain-keys__(key|logo|link):hover/);
    const keyHover = hoverBlock.match(/\.pain-keys__key:hover \{([^}]*)\}/)![1];
    expect([...keyHover.matchAll(/([a-z-]+):/g)].map((m) => m[1]).filter((p) => p !== "animation")).toEqual(["opacity"]);
    expect(hoverBlock).not.toMatch(/pain-keys__logo:hover \{/);
  });

  it("cảm ứng: phím cao tối thiểu 44px, tắt chuyển động khi người dùng chọn giảm", () => {
    expect(css).toMatch(/pointer: coarse\) \{[^}]*--key-h: clamp\(2\.75rem/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\) \{[^\n]*pain-keys__key/);
  });
});
