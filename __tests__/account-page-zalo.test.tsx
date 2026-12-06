// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const getUser = vi.hoisted(() => vi.fn());
const getStatus = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("@/modules/auth/server", () => ({ getCurrentUser: getUser }));
vi.mock("@/modules/auth/infrastructure/authRepo", () => ({ authRepo: {} }));
vi.mock("@/modules/auth/presentation/zaloActions", () => ({ getZaloLinkStatusAction: getStatus }));
vi.mock("@/app/(admin)/admin/(dashboard)/account/account-form", () => ({ default: () => null }));
vi.mock("@/modules/auth/presentation/components/ZaloLinkSection", () => ({ default: () => null }));

import AccountPage from "@/app/(admin)/admin/(dashboard)/account/page";

beforeEach(() => {
  getUser.mockReset();
  getStatus.mockReset();
  getStatus.mockResolvedValue({ data: { linked: false, displayName: "" }, error: null, status: 200 });
});

describe("/admin/account and the Zalo section", () => {
  it("asks Go about the Zalo link for an admin", async () => {
    getUser.mockResolvedValue({ id: "1", role: "admin" });
    await AccountPage();
    expect(getStatus).toHaveBeenCalledTimes(1);
  });

  it("does not call the Zalo routes for a plain user", async () => {
    getUser.mockResolvedValue({ id: "1", role: "user" });
    await AccountPage();
    expect(getStatus).not.toHaveBeenCalled();
  });

  it("still sends a signed-out visitor to /login", async () => {
    getUser.mockResolvedValue(null);
    await expect(AccountPage()).rejects.toThrow("REDIRECT /login");
  });
});
