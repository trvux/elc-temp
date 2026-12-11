// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/shared/lib/go-api", () => ({
  authHeaders: async () => ({ Authorization: "Bearer test-token" }),
}));

import {
  checkZaloLinkAction,
  createZaloLinkCodeAction,
  getZaloLinkStatusAction,
  unlinkZaloAction,
  cancelZaloLinkCodeAction,
} from "../zaloActions";

const fetchMock = vi.fn();

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("GO_API_URL", "http://go.test");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("createZaloLinkCodeAction", () => {
  it("POSTs /admin/zalo/link with the user's token and maps the JSON", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-07T10:00:00Z") });
    fetchMock.mockResolvedValue(
      json(200, { code: "ELC-ABCD1234", expires_at: "2026-12-07T10:10:00Z", bot_url: "https://zalo.me/elcbot" }),
    );
    const res = await createZaloLinkCodeAction();
    expect(res).toEqual({
      // How long the code lives, so the page counts down by its own clock, not by a skewed one.
      data: { code: "ELC-ABCD1234", expiresInMs: 600_000, botUrl: "https://zalo.me/elcbot" },
      error: null,
      status: 200,
    });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://go.test/admin/zalo/link");
    expect(init.method).toBe("POST");
    expect(init.headers.Authorization).toBe("Bearer test-token");
    expect(init.cache).toBe("no-store");
  });

  it("gives botUrl null when Go leaves bot_url out", async () => {
    fetchMock.mockResolvedValue(json(200, { code: "ELC-ABCD1234", expires_at: "2026-12-07T10:10:00Z" }));
    const res = await createZaloLinkCodeAction();
    expect(res.data?.botUrl).toBeNull();
  });

  it.each([
    ["no code", { expires_at: "2026-12-07T10:10:00Z" }],
    ["a code that is not text", { code: 12345, expires_at: "2026-12-07T10:10:00Z" }],
    ["no usable expiry", { code: "ELC-ABCD1234", expires_at: "later" }],
  ])("refuses an answer with %s instead of showing garbage", async (_name, body) => {
    fetchMock.mockResolvedValue(json(200, body));
    const res = await createZaloLinkCodeAction();
    expect(res.data).toBeNull();
    expect(res.error).toContain("không hợp lệ");
  });

  it("never writes the code to the log", async () => {
    const spies = [vi.spyOn(console, "log"), vi.spyOn(console, "info"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    fetchMock.mockResolvedValue(json(200, { code: "ELC-SECRET99", expires_at: "2026-12-07T10:10:00Z" }));
    await createZaloLinkCodeAction();
    fetchMock.mockResolvedValue(json(502, { code: "ZALO_ERROR", message: "ELC-SECRET99" }));
    await createZaloLinkCodeAction();
    for (const spy of spies) {
      expect(JSON.stringify(spy.mock.calls)).not.toContain("ELC-SECRET99");
    }
  });
});

describe("checkZaloLinkAction", () => {
  it("POSTs /admin/zalo/link/check and returns who got linked", async () => {
    fetchMock.mockResolvedValue(json(200, { linked: true, display_name: "Vũ" }));
    const res = await checkZaloLinkAction();
    expect(res.data).toEqual({ linked: true, displayName: "Vũ" });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://go.test/admin/zalo/link/check");
    expect(init.method).toBe("POST");
  });

  it("waits longer than Go's own 40 s limit for a long-poll check, so Go's answer wins", async () => {
    fetchMock.mockResolvedValue(json(200, { linked: false }));
    const timeout = vi.spyOn(AbortSignal, "timeout");
    await checkZaloLinkAction();
    expect(timeout).toHaveBeenCalledWith(45_000);
  });
});

describe("getZaloLinkStatusAction", () => {
  it("GETs /admin/zalo/me", async () => {
    fetchMock.mockResolvedValue(json(200, { linked: true, display_name: "Vũ" }));
    const res = await getZaloLinkStatusAction();
    expect(res.data).toEqual({ linked: true, displayName: "Vũ" });
    expect(fetchMock.mock.calls[0][0]).toBe("http://go.test/admin/zalo/me");
    expect(fetchMock.mock.calls[0][1].method ?? "GET").toBe("GET");
  });

  // The cancel button deletes only after reading "not linked": an answer that says nothing
  // must not pass for that.
  it.each([
    ["an empty object", () => json(200, {})],
    ["null", () => json(200, null)],
    ["no body (204)", () => new Response(null, { status: 204 })],
    ["linked that is not a boolean", () => json(200, { linked: "no" })],
  ])("refuses %s instead of reading it as 'not linked'", async (_name, answer) => {
    fetchMock.mockImplementation(async () => answer()); // a Response body can be read once
    for (const action of [getZaloLinkStatusAction, checkZaloLinkAction]) {
      const res = await action();
      expect(res.data).toBeNull();
      expect(res.error).toContain("không hợp lệ");
    }
  });

  it("treats a missing display_name as an empty one", async () => {
    fetchMock.mockResolvedValue(json(200, { linked: false }));
    const res = await getZaloLinkStatusAction();
    expect(res.data).toEqual({ linked: false, displayName: "" });
  });
});

describe("cancelZaloLinkCodeAction", () => {
  it("DELETEs /admin/zalo/link (only the waiting code) and accepts 204", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const res = await cancelZaloLinkCodeAction();
    expect(res.error).toBeNull();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://go.test/admin/zalo/link");
    expect(init.method).toBe("DELETE");
  });
});

describe("unlinkZaloAction", () => {
  it("DELETEs /admin/zalo/me and accepts 204", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const res = await unlinkZaloAction();
    expect(res).toEqual({ data: { linked: false, displayName: "" }, error: null, status: 204 });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://go.test/admin/zalo/me");
    expect(init.method).toBe("DELETE");
  });
});

describe("errors", () => {
  it.each([
    [429, "quá nhiều lần"],
    [502, "Zalo đang báo lỗi"],
    [503, "Chưa cấu hình Zalo"],
    [504, "quá chậm"],
    [401, "đăng nhập lại"],
    [403, "không được nhận thông báo"],
  ])("shows a Vietnamese message for %i", async (status, fragment) => {
    fetchMock.mockResolvedValue(json(status, { code: "X", message: "raw english text from upstream" }));
    const res = await checkZaloLinkAction();
    expect(res.data).toBeNull();
    expect(res.status).toBe(status);
    expect(res.error).toContain(fragment);
    expect(res.error).not.toContain("raw english text");
  });

  it("says so when the network fails or times out", async () => {
    fetchMock.mockRejectedValue(new DOMException("t", "TimeoutError"));
    const res = await getZaloLinkStatusAction();
    expect(res.data).toBeNull();
    expect(res.status).toBe(0);
    expect(res.error).toContain("Không kết nối được máy chủ");
  });

  it("says so when GO_API_URL is missing, without calling fetch", async () => {
    vi.stubEnv("GO_API_URL", "");
    const res = await getZaloLinkStatusAction();
    expect(res.error).toContain("Chưa cấu hình");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
