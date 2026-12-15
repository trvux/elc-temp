import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (p: string) => readFileSync(p, "utf8");
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === "__tests__" ? [] : files(join(dir, e.name))) : [join(dir, e.name)],
  );

// Giao diện mới chạy song song với bản cũ (elc-temp#171): hai bên không được lẫn vào nhau.
describe("giao diện mới tách khỏi bản cũ", () => {
  it("rex/ không dùng component cũ", () => {
    const bad = files("shared/components/rex").filter((f) =>
      /@\/shared\/components\/(ui|molecules|organisms)\//.test(read(f)),
    );
    expect(bad).toEqual([]);
  });

  it("mọi quy tắc trong rex.css chỉ áp khi trang bật data-ui=rex, trừ lớp riêng của rex", () => {
    const css = read("shared/styles/rex.css")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/@(theme|keyframes|utility)[^{]*\{(?:[^{}]|\{[^{}]*\})*\}/g, "")
      .replace(/@media[^{]*\{/g, "");
    const selectors = [...css.matchAll(/([^{}]+)\{/g)].flatMap((m) =>
      m[1].split(/,(?![^()]*\))/).map((s) => s.trim()),
    );
    const own = /^(\.dark )?\.(mesh|grain|dither-fade|search-pill|rich-text|rex-prose)\b/;
    expect(selectors.length).toBeGreaterThan(10);
    expect(selectors.filter((s) => !s.includes('[data-ui="rex"]') && !own.test(s))).toEqual([]);
  });
});
