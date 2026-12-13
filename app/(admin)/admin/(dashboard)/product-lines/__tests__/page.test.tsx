import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/product-line", () => ({ ProductLineManagement: () => null }));
vi.mock("@/modules/product-line/presentation/components/ProductLinesRex", () => ({
  ProductLinesRex: () => null,
  ProductLinesRexSkeleton: () => null,
}));

import { ProductLineManagement } from "@/modules/product-line";
import { ProductLinesRex } from "@/modules/product-line/presentation/components/ProductLinesRex";
import ProductLinesPage from "../page";

const page = () => ProductLinesPage({ searchParams: Promise.resolve({}) });

describe("/admin/product-lines chọn giao diện theo công tắc (#197)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(ProductLineManagement);
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(ProductLinesRex);
  });
});
