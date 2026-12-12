import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/review/presentation/components/ReviewManagement", () => ({
  ReviewManagement: () => null,
}));
vi.mock("@/modules/review/presentation/components/ReviewsRex", () => ({
  ReviewsRex: () => null,
  ReviewsRexSkeleton: () => null,
}));

import { ReviewManagement } from "@/modules/review/presentation/components/ReviewManagement";
import { ReviewsRex } from "@/modules/review/presentation/components/ReviewsRex";
import ReviewsPage from "../page";

const page = () => ReviewsPage({ searchParams: Promise.resolve({}) });

describe("/admin/reviews chọn giao diện theo công tắc (#171)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(ReviewManagement);
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(ReviewsRex);
  });
});
