import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/inquiry", () => ({ InquiryManagement: () => null }));
vi.mock("@/modules/inquiry/presentation/components/InquiriesRex", () => ({
  InquiriesRex: () => null,
  InquiriesRexSkeleton: () => null,
}));

import { InquiryManagement } from "@/modules/inquiry";
import { InquiriesRex } from "@/modules/inquiry/presentation/components/InquiriesRex";
import InquiriesPage from "../page";

const page = () => InquiriesPage({ searchParams: Promise.resolve({}) });

describe("/admin/inquiries chọn giao diện theo công tắc (#187)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(InquiryManagement);
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(InquiriesRex);
  });
});
