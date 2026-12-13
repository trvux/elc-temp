import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ cookie: undefined as string | undefined, user: null as null | { role: string } }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (state.cookie ? { value: state.cookie } : undefined) }),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`REDIRECT ${to}`);
  },
}));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/modules/auth/server", () => ({ getCurrentUser: async () => state.user }));
vi.mock("@/modules/auth/infrastructure/authRepo", () => ({ authRepo: {} }));
vi.mock("@/shared/lib/routing/start", () => ({
  ensureRoutingClient: () => null,
  statics: () => null,
}));

import type { RoutingOverview } from "@/shared/lib/routing/overview";

import RoutingPage from "../page";
import { RoutingLegacy } from "../routing-legacy";
import { RoutingRex } from "../routing-rex";

const page = () => RoutingPage({ searchParams: Promise.resolve({}) });

const view: RoutingOverview = {
  mode: "enforce",
  problem: null,
  version: "v42",
  loadedAt: "2026-12-12T01:00:00Z",
  from: "disk",
  rejection: { at: "2026-12-11T01:00:00Z", error: "bảng hỏng" },
  counts: { live: 1234, redirect: 56, gone: 78 },
  stats: {
    since: "2026-12-12T00:00:00Z",
    redirects: 11,
    gone: 22,
    probes: 33,
    staticWins: 44,
    topGone: [{ path: "/da-go-1", count: 9 }],
  },
  hidden: [{ list: "live", key: "/bi-che" }],
  unreached: [{ list: "redirect", key: "/khong-cham" }],
  check: {
    input: "/cu",
    result: {
      skipped: false,
      verdict: { decision: "pass", reason: "no-row" },
      row: { list: "redirect", key: "/cu" },
      version: "v42",
      reason: "Không có dòng nào khớp",
    },
  },
} as unknown as RoutingOverview;

const text = (el: React.ReactElement) =>
  renderToStaticMarkup(el)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ");

describe("/admin/routing: quyền và công tắc (#237)", () => {
  beforeEach(() => {
    state.cookie = undefined;
    state.user = { role: "admin" };
  });
  it("chưa đăng nhập: về /login", async () => {
    state.user = null;
    await expect(page()).rejects.toThrow("REDIRECT /login");
  });
  it("vai user: về /admin dù bật giao diện mới", async () => {
    state.user = { role: "user" };
    state.cookie = "rex";
    await expect(page()).rejects.toThrow("REDIRECT /admin");
  });
  it("admin_ui=old: trang cũ; admin_ui=rex: trang mới", async () => {
    state.cookie = "old";
    expect((await page()).type).toBe(RoutingLegacy);
    state.cookie = "rex";
    expect((await page()).type).toBe(RoutingRex);
  });
});

describe("hai giao diện hiện cùng một dữ liệu", () => {
  const legacy = text(<RoutingLegacy mode="enforce" input="/cu" view={view} />);
  const rex = text(<RoutingRex mode="enforce" input="/cu" view={view} />);
  it.each([
    "v42", "1234", "56", "78", "bảng hỏng", "/da-go-1", "/bi-che", "/khong-cham",
    "redirect /cu", "Không có dòng nào khớp", "cho đi tiếp (no-row)", "(từ bản lưu đĩa)", "enforce (router trả lời)",
  ])("%s", (needle) => {
    expect(legacy).toContain(needle);
    expect(rex).toContain(needle);
  });
  it("số đếm 308/410/404/tĩnh đều có ở bản mới", () => {
    for (const label of ["308", "410", "404 dò quét", "Trang tĩnh thắng", "Dòng matcher không chạm"]) {
      expect(rex).toContain(label);
    }
  });
  it("chưa có bảng: báo vấn đề, không báo lỗi giả", () => {
    const out = text(<RoutingRex mode="on" input={null} view={{ ...view, problem: "Chưa có bảng", version: null, counts: null, check: null }} />);
    expect(out).toContain("Chưa có bảng");
    expect(out).toContain("chưa có");
    expect(out).toContain("chỉ ghi log");
  });
});
