import { readFileSync, readdirSync } from "node:fs";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({ default: (p: { src: string; alt?: string }) => <img alt={p.alt ?? ""} src={p.src} /> }));

import type { ProjectWithCategory } from "@/modules/project/domain/types";
import { ProjectDetailRex } from "../project-detail-rex";
import { ProjectListRex } from "../project-list-rex";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | undefined;
let host: HTMLElement | undefined;
function mount(el: React.ReactElement): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(el));
  return host;
}
afterEach(() => {
  act(() => root?.unmount());
  host?.remove();
});

const project = (n: number, extra: Partial<ProjectWithCategory> = {}) =>
  ({ id: `p${n}`, title: `Biệt thự ${n}`, slug: `biet-thu-${n}`, images: [{ url: `/a${n}.jpg`, alt: `Ảnh ${n}` }], isFeatured: n === 1, ...extra }) as unknown as ProjectWithCategory;

const list = (over: Partial<React.ComponentProps<typeof ProjectListRex>> = {}) => (
  <ProjectListRex
    title="Các công trình ELC đã thực hiện"
    subtitle="Công trình tiêu biểu do ELC thi công."
    projects={[project(1), project(2)]}
    clearHref="/du-an"
    filters={<div data-testid="filters">Bộ lọc</div>}
    {...over}
  />
);

describe("danh sách dự án, giao diện mới (elc-temp#115)", () => {
  it("một h1, một main, mỗi dự án là liên kết về /du-an/<slug> trong danh sách có tên", () => {
    const el = mount(list());
    expect(el.querySelectorAll("h1")).toHaveLength(1);
    expect(el.querySelector("h1")!.textContent).toBe("Các công trình ELC đã thực hiện");
    expect(el.querySelectorAll("main")).toHaveLength(1);
    const links = [...el.querySelectorAll<HTMLAnchorElement>("ul[aria-label='Dự án'] a")].map((a) => a.getAttribute("href"));
    expect(links).toEqual(["/du-an/biet-thu-1", "/du-an/biet-thu-2"]);
    expect(el.querySelector("[data-surface='marketing']")).toBeTruthy();
  });

  it("bộ lọc nằm trong aside có tên; dự án nổi bật có nhãn chữ", () => {
    const el = mount(list());
    expect(el.querySelector("aside[aria-label='Bộ lọc dự án'] [data-testid=filters]")).toBeTruthy();
    expect(el.textContent).toContain("Nổi bật");
  });

  it("không có dự án: nói rõ đang trống và cho nút xóa bộ lọc về đúng đường dẫn", () => {
    const el = mount(list({ projects: [], clearHref: "/du-an/biet-thu" }));
    expect(el.querySelector("ul[aria-label='Dự án']")).toBeNull();
    const a = [...el.querySelectorAll("a")].find((x) => x.textContent === "Xóa tất cả bộ lọc");
    expect(a?.getAttribute("href")).toBe("/du-an/biet-thu");
  });

  it("ảnh đại diện của phân khúc và nội dung mô tả chỉ hiện khi có", () => {
    const none = mount(list());
    expect(none.querySelector("figure")).toBeNull();
    expect(none.querySelector("#projects-hero-content")).toBeNull();
    act(() => root!.unmount());
    host!.remove();
    const el = mount(list({ image: { src: "/loai.jpg", alt: "Biệt thự" }, content: <p>Mô tả phân khúc</p> }));
    expect(el.querySelector("figure img")?.getAttribute("alt")).toBe("Biệt thự");
    expect(el.querySelector("#projects-hero-content")?.textContent).toContain("Mô tả phân khúc");
  });
});

const rows = [{ label: "Địa điểm", value: "TP.HCM" }, { label: "Bảo hành", value: "24 tháng" }];
const detail = (over: Partial<React.ComponentProps<typeof ProjectDetailRex>> = {}) => (
  <ProjectDetailRex
    title="Biệt thự Thảo Điền"
    titleAlign="left"
    categoryLabel="Biệt thự"
    images={[{ url: "/c.jpg", alt: "Mặt tiền" }, { url: "/d.jpg", alt: "" }]}
    facts={rows}
    body={<p>Nội dung bài viết</p>}
    prev={{ title: "Văn phòng A", href: "/du-an/van-phong-a" }}
    next={null}
    share={<button type="button">Chia sẻ</button>}
    related={<section aria-label="Dự án liên quan" />}
    {...over}
  />
);

describe("chi tiết dự án, giao diện mới (elc-temp#115)", () => {
  it("một h1 là tên dự án, nằm trong article; có thông tin dự án dạng dl và nội dung bài", () => {
    const el = mount(detail());
    expect(el.querySelectorAll("h1")).toHaveLength(1);
    expect(el.querySelector("article h1")!.textContent).toBe("Biệt thự Thảo Điền");
    expect([...el.querySelectorAll("dl dt")].map((d) => d.textContent)).toEqual(["Địa điểm", "Bảo hành"]);
    expect(el.querySelector("article")!.textContent).toContain("Nội dung bài viết");
    expect(el.textContent).toContain("Biệt thự");
  });

  it("ảnh bìa là ảnh đầu, các ảnh sau có alt dự phòng theo tên và số thứ tự", () => {
    const el = mount(detail());
    const alts = [...el.querySelectorAll("img")].map((i) => i.getAttribute("alt"));
    expect(alts).toEqual(["Mặt tiền", "Biệt thự Thảo Điền - ảnh 2"]);
  });

  it("điều hướng trước/sau: chỉ hiện bên có dự án; không có cả hai thì bỏ hẳn khối", () => {
    const el = mount(detail());
    const nav = el.querySelector("nav[aria-label='Dự án trước và sau']")!;
    expect(nav.querySelectorAll("a")).toHaveLength(1);
    expect(nav.querySelector("a")!.getAttribute("href")).toBe("/du-an/van-phong-a");
    act(() => root!.unmount());
    host!.remove();
    const el2 = mount(detail({ prev: null, next: null }));
    expect(el2.querySelector("nav[aria-label='Dự án trước và sau']")).toBeNull();
  });

  it("không có thông tin dự án thì không dựng dl rỗng; căn tiêu đề theo titleAlign", () => {
    const el = mount(detail({ facts: [], titleAlign: "center" }));
    expect(el.querySelector("dl")).toBeNull();
    expect(el.querySelector("h1")!.className).toContain("text-center");
  });
});

describe("thư mục rex/project theo token", () => {
  const dir = "shared/components/rex/project";
  const files = readdirSync(dir).filter((f) => f.endsWith(".tsx"));
  it("có file nguồn để kiểm", () => expect(files.length).toBeGreaterThan(0));
  for (const f of files) {
    const src = readFileSync(`${dir}/${f}`, "utf8");
    it(`${f}: không màu viết thẳng, không giá trị Tailwind tùy ý, không gạch ngang dài trong chữ, không Card cũ, không icon ngoài Lucide`, () => {
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(src).not.toMatch(/className="[^"]*\[[^\]"]*(px|rem|%|vh|vw)\]/);
      expect(src).not.toMatch(/>[^<{]*—[^<{]*</);
      expect(src).not.toMatch(/components\/(ui|rex\/ui)\/card/);
      expect(src).not.toMatch(/phosphor/);
    });
  }
});
