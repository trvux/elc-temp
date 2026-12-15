// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const bySlug = vi.hoisted(() => vi.fn());
vi.mock("@/modules/service/presentation/actions", () => ({
  getServiceBySlugAction: bySlug,
  getServicesAction: vi.fn(async () => ({ data: [] })),
}));
vi.mock("@/modules/service/presentation/components/public/ServiceDetailModule", () => ({
  ServiceDetailModule: () => null,
}));
const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/faq", () => ({ getFAQsAction: vi.fn(async () => ({ data: [] })) }));
vi.mock("@/shared/components/organisms/layout/user/preview-content", () => ({ PreviewContent: () => null }));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

import ServiceSlugPage, { generateMetadata } from "@/app/(public)/dich-vu/[slug]/page";

const service = (isPublished: boolean) => ({
  id: "s1",
  slug: "he-thong-chiller",
  title: "Hệ thống chiller",
  description: "mô tả",
  images: [],
  isPublished,
});
const params = Promise.resolve({ slug: "he-thong-chiller" });

beforeEach(() => {
  bySlug.mockReset();
  cookie.value = undefined;
});

describe("/dich-vu/[slug]", () => {
  it("is a 404 for a service that is not published", async () => {
    bySlug.mockResolvedValue(service(false));
    await expect(ServiceSlugPage({ params })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("is a 404 for a service that does not exist", async () => {
    bySlug.mockResolvedValue(null);
    await expect(ServiceSlugPage({ params })).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("renders a published service with the new UI by default", async () => {
    bySlug.mockResolvedValue(service(true));
    const el = (await ServiceSlugPage({ params })) as { type: { name: string } };
    expect(el.type.name).toBe("ServiceDetailRex");
  });

  it("renders a published service with the old UI when public_ui=old", async () => {
    cookie.value = "old";
    bySlug.mockResolvedValue(service(true));
    const el = (await ServiceSlugPage({ params })) as { type: { name: string } };
    expect(el.type.name).toBe("ServiceDetailModule");
  });

  it("gives no title or canonical for a service that is not published", async () => {
    bySlug.mockResolvedValue(service(false));
    expect(await generateMetadata({ params })).toEqual({});
    bySlug.mockResolvedValue(service(true));
    expect((await generateMetadata({ params })).alternates?.canonical).toContain("/dich-vu/he-thong-chiller");
  });
});
