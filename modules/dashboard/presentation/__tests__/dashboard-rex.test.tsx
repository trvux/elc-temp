import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));
vi.mock("@/modules/catalog/presentation/actions", () => ({
  getProductsAction: async () => ({ data: [], error: null }),
}));
vi.mock("@/modules/dashboard/presentation/actions", () => ({
  getDashboardStatsAction: async () => ({
    data: {
      counts: { products: 4, categories: 2, brands: 1, projects: 3, services: 2, news: 5, pages: 1, contacts: 2, branches: 1 },
      topViewedProducts: [],
      categoryDistribution: [],
    },
    error: null,
  }),
}));
vi.mock("@/modules/inquiry", () => ({
  CHANNEL_LABEL: { web: "Website", zalo: "Zalo" },
  getInquiriesAction: async () => ({ data: [], error: null }),
}));
vi.mock("@/modules/news/presentation/actions", () => ({ getNewsAction: async () => ({ data: [], error: null }) }));
vi.mock("@/modules/project/presentation/actions", () => ({
  getProjectsAdminAction: async () => ({ data: [], error: null }),
}));
vi.mock("@/modules/review/presentation/actions", () => ({
  getAdminReviewsAction: async () => ({ data: [], error: null }),
}));

import { DashboardRex } from "../components/DashboardRex";

const render = async (ngay?: string) =>
  renderToStaticMarkup(await DashboardRex({ searchParams: Promise.resolve({ ngay }) }));

describe("DashboardRex (/admin giao diện mới)", () => {
  it("có đúng một h1 và thanh chọn kỳ có nhãn", async () => {
    const h = await render();
    expect(h.match(/<h1[ >]/g)).toHaveLength(1);
    expect(h).toContain("Tổng quan");
    expect(h).toContain('aria-label="Khoảng thời gian"');
  });

  it("đánh dấu kỳ đang chọn bằng aria-current", async () => {
    const h = await render("90");
    expect(h).toMatch(/aria-current="true"[^>]*>90 ngày|90 ngày/);
    expect(h.match(/aria-current="true"/g)).toHaveLength(1);
  });

  it("liên kết kho nội dung giữ đúng route admin", async () => {
    const h = await render();
    for (const p of ["/admin/products", "/admin/news", "/admin/branches"]) expect(h).toContain(`href="${p}"`);
  });

  it("không dùng gạch ngang dài, không lộ lớp bản cũ", async () => {
    const h = await render();
    expect(h).not.toContain("—");
    expect(h).not.toMatch(/bg-(white|gray|slate)-|text-(gray|slate)-/);
  });
});
