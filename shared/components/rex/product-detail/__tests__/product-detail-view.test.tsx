import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Các khối có hành vi riêng (thư viện ảnh, chọn biến thể, thanh dính, đánh giá...) giả lập: test này chỉ kiểm phần trình bày mới.
vi.mock("next/link", () => ({ default: (p: { href: string; children: React.ReactNode }) => <a href={p.href}>{p.children}</a> }));
vi.mock("@/modules/catalog/presentation/components/public/ProductImageGallery", () => ({ ProductImageGallery: () => <div data-x="gallery" /> }));
vi.mock("@/modules/catalog/presentation/components/public/ProductVariantSwitcher", () => ({ ProductVariantSwitcher: () => <div data-x="variants" /> }));
vi.mock("@/shared/components/organisms/layout/user/product-floating-bar", () => ({ ProductFloatingBar: () => <div data-x="floating" /> }));
vi.mock("@/shared/components/organisms/layout/user/preview-content", () => ({ PreviewContent: () => <div data-x="prose" /> }));
vi.mock("@/shared/components/organisms/layout/user/breadcrumbs", () => ({ Breadcrumbs: () => <nav aria-label="breadcrumb" /> }));

import { ProductDetailView } from "../product-detail-view";

const attr = (id: string, name: string, valueText: string, groupLabel: string | null = null) => ({
  id, attributeDefinitionId: id, code: id, name, groupLabel, dataType: "text" as const, options: [], valueText,
});

function render(over: Record<string, unknown> = {}) {
  const product = {
    id: "p1", slug: "may-lanh-x", name: "Máy lạnh Daikin 1HP FTKB25ZVMV", description: "<p>Mô tả</p>",
    highlights: [], images: [], variants: [], options: [], brand: { name: "Daikin" },
    attributeValues: [attr("a1", "Công suất", "1 HP", "Dàn lạnh"), attr("a2", "Loại gas", "R32")],
    ...over,
  };
  return renderToStaticMarkup(
    <ProductDetailView
      product={product as any}
      category={{ id: "c1", name: "Máy lạnh treo tường", slug: "may-lanh-treo-tuong" } as never}
      modelCode="FTKB25ZVMV"
      contacts={[]}
      finalPrice={null}
      defaultVariant={null}
      related={null}
      faqs={null}
      reviews={null}
      services={null}
      currentYear={2026}
    />,
  );
}
function doc(html: string) {
  const d = document.implementation.createHTMLDocument("t");
  d.body.innerHTML = html;
  return d;
}

describe("chi tiết sản phẩm, giao diện mới", () => {
  it("một h1 là tên sản phẩm; mã model hiện bằng chữ mono ngay dưới", () => {
    const d = doc(render());
    expect(d.querySelectorAll("h1")).toHaveLength(1);
    expect(d.querySelector("h1")!.textContent).toBe("Máy lạnh Daikin 1HP FTKB25ZVMV");
    expect([...d.querySelectorAll(".font-mono")].some((e) => e.textContent?.includes("FTKB25ZVMV"))).toBe(true);
  });

  it("là một main duy nhất; mỗi khối là section có tên", () => {
    const d = doc(render());
    expect(d.querySelectorAll("main")).toHaveLength(1);
    const secs = [...d.querySelectorAll("section")];
    expect(secs.length).toBeGreaterThanOrEqual(2);
    for (const s of secs) expect(s.getAttribute("aria-labelledby")).toBeTruthy();
  });

  it("bảng thông số là table có caption và th scope, nhóm theo nhãn nhóm", () => {
    const d = doc(render());
    const t = d.querySelector("table")!;
    expect(t.querySelector("caption")).not.toBeNull();
    expect(t.querySelectorAll('th[scope="row"]').length).toBe(2);
    expect(t.textContent).toContain("Dàn lạnh");
    expect(t.textContent).toContain("R32");
  });

  it("không có giá: ghi 'Liên hệ báo giá', không có số 0 hay dấu gạch ở chỗ giá", () => {
    const html = render();
    expect(html).toContain("Liên hệ báo giá");
    expect(html).not.toContain("—");
  });

  it("có giá: hiện giá định dạng tiền Việt bằng chữ mono", () => {
    const d = doc(render({ }));
    expect(d.body.textContent).not.toMatch(/\d\.\d{3}\.\d{3}\s?₫/);
    const html = renderToStaticMarkup(
      <ProductDetailView
        product={{ id: "p", slug: "s", name: "N", images: [], variants: [], options: [], attributeValues: [] } as never}
        category={{ id: "c", name: "C", slug: "c" } as never}
        modelCode={null} contacts={[]} finalPrice={26191296} defaultVariant={null}
        related={null} faqs={null} reviews={null} services={null} currentYear={2026}
      />,
    );
    expect(html).toMatch(/26\.191\.000/);
    expect(html).not.toContain("Liên hệ báo giá");
  });

  it("thiếu thuộc tính thì ẩn bảng, không để dòng trống; mô tả nằm trong details (vẫn có trong HTML)", () => {
    const d = doc(render({ attributeValues: [] }));
    expect(d.querySelector("table")).toBeNull();
    expect(d.querySelector("details")!.textContent).toBeDefined();
    expect(d.querySelector('[data-x="prose"]')).not.toBeNull();
  });

  it("không lộ lớp của giao diện cũ, không màu viết thẳng, không giá trị Tailwind tùy ý, không gạch ngang dài", () => {
    const html = render();
    expect(html).not.toMatch(/type-headline|type-title|border-dashed|max-w-350/);
    expect(html).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(|class="[^"]*\[[^\]]+\]/);
    expect(html).not.toContain("—");
  });

  it("có breadcrumb, thư viện ảnh, chọn biến thể và thanh dính điện thoại", () => {
    const d = doc(render());
    for (const k of ["gallery", "variants", "floating"]) expect(d.querySelector(`[data-x="${k}"]`)).not.toBeNull();
    expect(d.querySelector("nav")).not.toBeNull();
  });
});
