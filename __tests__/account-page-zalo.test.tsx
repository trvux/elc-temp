// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.hoisted(() => vi.fn());
const getStatus = vi.hoisted(() => vi.fn());
const cookie = vi.hoisted(() => ({ value: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("@/modules/auth/server", () => ({ getCurrentUser: getUser }));
vi.mock("@/modules/auth/infrastructure/authRepo", () => ({ authRepo: {} }));
vi.mock("@/modules/auth/presentation/zaloActions", () => ({ getZaloLinkStatusAction: getStatus }));
vi.mock("@/app/(admin)/admin/(dashboard)/account/account-form", () => ({ default: () => null }));
vi.mock("@/app/(admin)/admin/(dashboard)/account/account-form-rex", () => ({ default: () => null }));

import AccountPage from "@/app/(admin)/admin/(dashboard)/account/page";
import ZaloLinkSection from "@/modules/auth/presentation/components/ZaloLinkSection";

// What the page hands to AccountForm as its children: the real section, or nothing.
function sectionOf(page: unknown) {
  const form = page as { props: { children?: { type: unknown; props: Record<string, unknown> } | false | null } };
  return form.props.children || null;
}

beforeEach(() => {
  cookie.value = undefined;
  getUser.mockReset();
  getStatus.mockReset();
  getStatus.mockResolvedValue({ data: { linked: false, displayName: "" }, error: null, status: 200 });
});

describe("/admin/account and the Zalo section", () => {
  it("asks Go about the Zalo link for an admin", async () => {
    getUser.mockResolvedValue({ id: "1", role: "admin" });
    const section = sectionOf(await AccountPage());
    expect(getStatus).toHaveBeenCalledTimes(1);
    expect(section?.type).toBe(ZaloLinkSection);
    expect(section?.props.role).toBe("admin");
    expect(section?.props.initialStatus).toEqual({ data: { linked: false, displayName: "" }, error: null, status: 200 });
  });

  it("shows the section to a plain user too", async () => {
    getUser.mockResolvedValue({ id: "1", role: "user" });
    const section = sectionOf(await AccountPage());
    expect(getStatus).toHaveBeenCalledTimes(1);
    expect(section?.type).toBe(ZaloLinkSection);
  });

  it("does not call the Zalo routes for a member", async () => {
    getUser.mockResolvedValue({ id: "1", role: "member" });
    const section = sectionOf(await AccountPage());
    expect(getStatus).not.toHaveBeenCalled();
    expect(section).toBeNull();
  });

  it("still sends a signed-out visitor to /login", async () => {
    getUser.mockResolvedValue(null);
    await expect(AccountPage()).rejects.toThrow("REDIRECT /login");
  });

  it("admin_ui=old: bản cũ; mặc định hoặc admin_ui=rex: bản mới với khối Zalo kiểu mới (#235)", async () => {
    getUser.mockResolvedValue({ id: "1", role: "admin" });
    cookie.value = "old";
    const old = (await AccountPage()) as { type: unknown };
    cookie.value = undefined;
    const byDefault = (await AccountPage()) as { type: unknown };
    cookie.value = "rex";
    const rex = (await AccountPage()) as { type: unknown; props: { children: { type: unknown; props: Record<string, unknown> } } };
    expect(rex.type).not.toBe(old.type);
    expect(byDefault.type).toBe(rex.type);
    expect(rex.props.children.type).toBe(ZaloLinkSection);
    expect(rex.props.children.props.rex).toBe(true);
    expect(rex.props.children.props.initialStatus).toEqual({ data: { linked: false, displayName: "" }, error: null, status: 200 });
  });

  it("bản mới cũng không gọi Zalo cho thành viên", async () => {
    getUser.mockResolvedValue({ id: "1", role: "member" });
    cookie.value = "rex";
    await AccountPage();
    expect(getStatus).not.toHaveBeenCalled();
  });
});
