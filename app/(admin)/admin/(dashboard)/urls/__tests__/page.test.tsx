import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/redirect/presentation/components/UrlLedger", () => ({
  UrlLedger: () => null,
}));
vi.mock("@/modules/redirect/presentation/components/UrlsRex", () => ({
  UrlsRex: () => null,
  UrlsRexSkeleton: () => null,
}));

import { UrlLedger } from "@/modules/redirect/presentation/components/UrlLedger";
import { UrlsRex } from "@/modules/redirect/presentation/components/UrlsRex";
import UrlsPage from "../page";

const page = () => UrlsPage({ searchParams: Promise.resolve({}) });

describe("/admin/urls chọn giao diện theo công tắc (#171)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(UrlLedger);
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(UrlsRex);
  });
});
