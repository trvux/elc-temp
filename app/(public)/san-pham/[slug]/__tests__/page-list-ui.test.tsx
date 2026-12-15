import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactElement } from "react";

// elc-temp#115: nhánh danh sách chọn giao diện theo cookie public_ui; mặc định là mới, "old" ra bản cũ. Chi tiết sản phẩm không đổi.
const cookie = vi.fn<(name: string) => { value: string } | undefined>();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: (n: string) => cookie(n) }) }));
const resolve = vi.fn();
vi.mock("@/modules/catalog/presentation/resolveProductPath", () => ({ resolveProductPathFromDb: (s: string) => resolve(s) }));
vi.mock("@/modules/catalog/presentation/components/public/ProductListModule", () => ({ ProductListModule: () => null }));
vi.mock("@/modules/catalog/presentation/components/public/ProductDetailModule", () => ({ ProductDetailModule: () => null }));
vi.mock("@/modules/catalog/presentation/components/public/rex/product-detail-rex", () => ({ ProductDetailRex: () => null }));
vi.mock("@/shared/lib/indexability", () => ({ isNoindex: async () => false }));

import FlatSlugPage from "../page";

const call = async () => (await FlatSlugPage({ params: Promise.resolve({ slug: "may-lanh" }), searchParams: Promise.resolve({ sort_by: "newest" }) })) as ReactElement<{ variant: string; searchParams: unknown }>;

beforeEach(() => {
  cookie.mockReset();
  resolve.mockResolvedValue({ type: "group", data: { id: "g", name: "Máy lạnh", slug: "may-lanh" } });
});

describe("/san-pham/[slug] nhánh danh sách theo công tắc public_ui", () => {
  it("không có cookie: giao diện mới, truyền nguyên searchParams", async () => {
    const el = await call();
    expect(el.props.variant).toBe("rex");
    expect(el.props.searchParams).toEqual({ sort_by: "newest" });
  });
  it("cookie public_ui=old: bản cũ", async () => {
    cookie.mockImplementation((n) => (n === "public_ui" ? { value: "old" } : undefined));
    expect((await call()).props.variant).toBe("old");
  });
});
