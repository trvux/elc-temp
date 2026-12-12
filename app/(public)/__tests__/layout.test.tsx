import type { ReactElement, ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookie = vi.hoisted(() => ({ value: undefined as string | undefined, admin: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (n: string) => {
      const v = n === "public_ui" ? cookie.value : n === "admin_ui" ? cookie.admin : undefined;
      return v ? { value: v } : undefined;
    } }),
}));
vi.mock("next/script", () => ({ default: () => null }));
vi.mock("@/modules/settings", () => ({
  getPublicLayoutData: async () => ({
    contacts: [],
    branches: [{ id: "b", name: "Q1", address: "1 A" }],
    pages: [],
    brands: [],
    groupCategories: [],
    categoriesList: [],
    projectTypes: [],
    projectTypesWithProjects: [],
    services: [],
    currentYear: 2026,
  }),
}));
vi.mock("@/shared/lib/consent-server", () => ({ getStoredConsent: async () => null }));
vi.mock("@/shared/components/organisms/layout/user/footer", () => ({ Footer: function OldFooter() { return null; } }));
vi.mock("@/shared/components/organisms/layout/user/header", () => ({ Header: function OldHeader() { return null; } }));
vi.mock("@/shared/components/organisms/layout/user/chunk-error-listener", () => ({ ChunkErrorListener: () => null }));
vi.mock("@/shared/components/organisms/layout/user/top-progress-bar", () => ({ TopProgressBar: () => null }));
vi.mock("@/shared/components/organisms/layout/user/consent-banner", () => ({ ConsentBanner: () => null }));
vi.mock("@/shared/components/organisms/sections/sticky-contact-actions", () => ({ StickyContactActions: () => null }));
vi.mock("@/shared/providers/filter-transition-provider", () => ({ FilterTransitionProvider: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/shared/providers/product-floating-provider", () => ({ ProductFloatingProvider: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/shared/providers/contact-provider", () => ({ ContactProvider: ({ children }: { children: ReactNode }) => children }));

import { SiteFooter } from "@/shared/components/rex/patterns/site-footer";
import { SiteHeader } from "@/shared/components/rex/patterns/site-header";
import { Footer } from "@/shared/components/organisms/layout/user/footer";
import { Header } from "@/shared/components/organisms/layout/user/header";
import PublicLayout from "../layout";

// Đi hết cây phần tử React, không render: đủ để biết khung nào được chọn.
function types(node: ReactNode, out = new Set<unknown>()): Set<unknown> {
  if (Array.isArray(node)) node.forEach((n) => types(n, out));
  else if (node && typeof node === "object" && "type" in node) {
    const el = node as ReactElement<{ children?: ReactNode }>;
    out.add(el.type);
    types(el.props?.children, out);
  }
  return out;
}

describe("(public) chọn khung theo công tắc (elc-temp#115)", () => {
  beforeEach(() => {
    cookie.value = undefined;
    cookie.admin = undefined;
  });

  it("khách thường (không cookie): khung cũ, không có khung mới", async () => {
    const t = types(await PublicLayout({ children: <p>trang</p> }));
    expect(t.has(Header)).toBe(true);
    expect(t.has(Footer)).toBe(true);
    expect(t.has(SiteHeader)).toBe(false);
    expect(t.has(SiteFooter)).toBe(false);
  });

  it("public_ui=rex: khung mới, không còn khung cũ", async () => {
    cookie.value = "rex";
    const t = types(await PublicLayout({ children: <p>trang</p> }));
    expect(t.has(SiteHeader)).toBe(true);
    expect(t.has(SiteFooter)).toBe(true);
    expect(t.has(Header)).toBe(false);
    expect(t.has(Footer)).toBe(false);
  });

  it("cookie giá trị khác rex: vẫn khung cũ", async () => {
    cookie.value = "old";
    const t = types(await PublicLayout({ children: <p>trang</p> }));
    expect(t.has(Header)).toBe(true);
    expect(t.has(SiteHeader)).toBe(false);
  });

  it("admin_ui=rex một mình KHÔNG đổi trang công khai (cookie tách riêng)", async () => {
    cookie.admin = "rex";
    const t = types(await PublicLayout({ children: <p>trang</p> }));
    expect(t.has(Header)).toBe(true);
    expect(t.has(Footer)).toBe(true);
    expect(t.has(SiteHeader)).toBe(false);
    expect(t.has(SiteFooter)).toBe(false);
  });
});
