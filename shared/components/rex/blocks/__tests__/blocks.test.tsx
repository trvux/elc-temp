import { readFileSync } from "node:fs";
import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({ default: (p: { src: string; alt?: string }) => <img alt={p.alt ?? ""} src={p.src} /> }));
vi.mock("next/link", () => ({ default: ({ href, children, ...r }: { href: string; children: React.ReactNode }) => <a href={href} {...r}>{children}</a> }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { Breadcrumbs } from "../breadcrumbs";
import { Prose } from "../prose";
import { ShareButton } from "../share-button";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLElement | undefined;
function mount(el: ReactElement): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(el));
  return host;
}
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
  root = undefined;
});

const OLD = /\b(type-(headline|title|heading|body|label|legal|caption)|animate-fade-in-up|typeset|text-\[|max-w-\[)/;

describe("Prose", () => {
  const doc = {
    type: "doc",
    content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Tiêu đề" }] },
      { type: "paragraph", content: [{ type: "text", text: "Nội dung" }] },
      { type: "image", attrs: { src: "/a.png" } },
    ],
  };
  it("trả null khi không có nội dung", () => {
    expect(renderToStaticMarkup(<Prose content={null} />)).toBe("");
  });
  it("dựng rich-text thành HTML trong khung rich-text, không dùng lớp typeset cũ", () => {
    const html = renderToStaticMarkup(<Prose content={doc} fallbackAlt="Tên bài" />);
    expect(html).toContain("<h2");
    expect(html).toContain("Nội dung");
    expect(html).toContain('alt="Tên bài"');
    expect(html).not.toMatch(OLD);
  });
  it("bảng cuộn trong khối, ảnh và iframe không vượt khung", () => {
    const html = renderToStaticMarkup(<Prose content="<table><tbody><tr><th>A</th></tr></tbody></table>" />);
    expect(html).toContain('class="rex-prose');
    expect(html).not.toContain("[&amp;");
    const css = readFileSync("shared/styles/rex.css", "utf8");
    expect(css).toMatch(/\.rex-prose \.table-wrapper \{[^}]*overflow-x: auto/);
    expect(css).toMatch(/\.rex-prose img[^{]*\{[^}]*max-width: 100%/);
    expect(css).toMatch(/\.rex-prose iframe \{[^}]*aspect-ratio: 16 \/ 9/);
  });
  it("bảng có caption và scope", () => {
    const html = renderToStaticMarkup(<Prose content="<h2>Bảng giá</h2><table><tbody><tr><th>A</th></tr><tr><td>1</td></tr></tbody></table>" />);
    expect(html).toContain("<caption");
    expect(html).toContain('scope="col"');
  });
});

describe("Breadcrumbs", () => {
  it("giữ JSON-LD BreadcrumbList, thêm Trang chủ ở đầu", () => {
    const html = renderToStaticMarkup(<Breadcrumbs items={[{ label: "Tin tức", href: "/tin-tuc" }, { label: "Bài" }]} />);
    const m = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/);
    const ld = JSON.parse(m![1].replace(/\\u003c/g, "<"));
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(ld.itemListElement.map((x: { name: string }) => x.name)).toEqual(["Trang chủ", "Tin tức", "Bài"]);
    expect(ld.itemListElement[2].item).toBeUndefined();
    expect(html).toMatch(/aria-current="page"/);
    expect(html).not.toMatch(OLD);
  });
});

describe("ShareButton", () => {
  it("mở danh sách chia sẻ khi không có navigator.share", async () => {
    const el = mount(<ShareButton url="https://x.vn/a" title="Bài" />);
    const btn = el.querySelector("button[aria-label='Chia sẻ']") as HTMLButtonElement;
    expect(btn).toBeTruthy();
    await act(async () => btn.click());
    expect(document.body.textContent).toContain("Sao chép liên kết");
    expect(document.body.innerHTML).toContain("facebook.com/sharer");
  });
  it("dùng bảng chia sẻ của máy khi có navigator.share", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", { value: share, configurable: true });
    const el = mount(<ShareButton url="https://x.vn/a" title="Bài" />);
    await act(async () => (el.querySelector("button") as HTMLButtonElement).click());
    expect(share).toHaveBeenCalledWith({ title: "Bài", url: "https://x.vn/a" });
    delete (navigator as { share?: unknown }).share;
  });
});
