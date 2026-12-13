import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/attribute-definition", () => ({ AttributeDefinitionManagement: () => null }));
vi.mock("@/modules/attribute-definition/presentation/components/AttributesRex", () => ({
  AttributesRex: () => null,
  AttributesRexSkeleton: () => null,
}));

import { AttributeDefinitionManagement } from "@/modules/attribute-definition";
import { AttributesRex } from "@/modules/attribute-definition/presentation/components/AttributesRex";
import AttributeDefinitionsPage from "../page";

const page = () => AttributeDefinitionsPage({ searchParams: Promise.resolve({}) });

describe("/admin/attribute-definitions chọn giao diện theo công tắc (#199)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(AttributeDefinitionManagement);
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(AttributesRex);
  });
});
