import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("@/modules/contact/presentation/components/ContactManagement", () => ({
  ContactManagement: () => null,
}));
vi.mock("@/modules/contact/presentation/components/ContactsRex", () => ({
  ContactsRex: () => null,
  ContactsRexSkeleton: () => null,
}));

import { ContactManagement } from "@/modules/contact/presentation/components/ContactManagement";
import { ContactsRex } from "@/modules/contact/presentation/components/ContactsRex";
import ContactsPage from "../page";

const page = () => ContactsPage({ searchParams: Promise.resolve({}) });

describe("/admin/contacts chọn giao diện theo công tắc (#171)", () => {
  beforeEach(() => {
    cookie.value = undefined;
  });

  it("admin_ui=old: trang cũ", async () => {
    cookie.value = "old";
    expect((await page()).type).toBe(ContactManagement);
  });

  it("admin_ui=rex: trang mới", async () => {
    cookie.value = "rex";
    expect((await page()).props.children.type).toBe(ContactsRex);
  });
});
