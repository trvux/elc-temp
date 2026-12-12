import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/event/presentation/components/SearchTerms", () => ({
  SearchTerms: () => null,
}));
vi.mock("@/modules/event/presentation/components/SearchTermsRex", () => ({
  SearchTermsRex: () => null,
  SearchTermsRexSkeleton: () => null,
}));

import { SearchTerms } from "@/modules/event/presentation/components/SearchTerms";
import { SearchTermsRex } from "@/modules/event/presentation/components/SearchTermsRex";
import SearchTermsPage from "../page";

const page = () => SearchTermsPage({ searchParams: Promise.resolve({}) });

describe("/admin/search-terms chọn giao diện theo công tắc (#171)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(SearchTerms);
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(SearchTermsRex);
  });
});
