// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/shared/lib/go-api", () => ({
  authHeaders: async () => ({ Authorization: "Bearer t" }),
}));

import { channelState, isMe } from "../../domain";
import { getAlertRecipientsAction } from "../actions";

const fetchMock = vi.fn();
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("GO_API_URL", "http://go.test");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("getAlertRecipientsAction", () => {
  it("GETs /admin/alerts/recipients with the token and maps it", async () => {
    fetchMock.mockResolvedValue(
      json(200, {
        email: { configured: true, recipients: [{ name: "a@x.vn", reason: "account" }] },
        zalo: { configured: true, recipients: [{ name: "Lan", detail: "1234", reason: "linked" }, { name: "N***n", reason: "env" }] },
      }),
    );
    const res = await getAlertRecipientsAction();
    expect(fetchMock.mock.calls[0][0]).toBe("http://go.test/admin/alerts/recipients");
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe("Bearer t");
    expect(res.error).toBeNull();
    expect(res.data?.zalo.recipients[0]).toEqual({ name: "Lan", detail: "1234", reason: "linked" });
    expect(res.data?.zalo.recipients[1]).toEqual({ name: "N***n", reason: "env" });
  });

  it.each([
    [401, "hết hạn"],
    [403, "không có quyền"],
    [500, "hãy thử lại"],
  ])("maps %s to fixed text and keeps the status", async (status, text) => {
    fetchMock.mockResolvedValue(json(status, { message: "secret detail" }));
    const res = await getAlertRecipientsAction();
    expect(res.status).toBe(status);
    expect(res.error).toContain(text);
    expect(res.error).not.toContain("secret");
  });

  it("rejects an answer of the wrong shape", async () => {
    fetchMock.mockResolvedValue(json(200, { email: {} }));
    const res = await getAlertRecipientsAction();
    expect(res.data).toBeNull();
    expect(res.status).toBe(502);
  });

  it("reports a network failure as status 0", async () => {
    fetchMock.mockRejectedValue(new Error("down"));
    expect((await getAlertRecipientsAction()).status).toBe(0);
  });
});

describe("is_me from Go", () => {
  it("is read, and wins over the guess", async () => {
    fetchMock.mockResolvedValue(
      json(200, {
        email: { configured: true, recipients: [] },
        zalo: { configured: true, recipients: [{ name: "Lan", detail: "…1", reason: "linked", is_me: true }] },
      }),
    );
    const res = await getAlertRecipientsAction();
    expect(res.data?.zalo.recipients[0].isMe).toBe(true);
    expect(isMe({ name: "Hoa", reason: "linked", isMe: true }, { name: "Lan", email: "l@x.vn" }, "zalo")).toBe(true);
    expect(isMe({ name: "Lan", reason: "linked", isMe: false }, { name: "Lan", email: "l@x.vn" }, "zalo")).toBe(false);
  });
});

describe("channelState", () => {
  it("tells not configured from nobody", () => {
    expect(channelState({ configured: false, recipients: [] })).toBe("not-configured");
    expect(channelState({ configured: true, recipients: [] })).toBe("empty");
    expect(channelState({ configured: true, recipients: [{ name: "a", reason: "env" }] })).toBe("ok");
  });
});

describe("isMe", () => {
  const me = { name: "Lan", email: "lan@x.vn" };
  it("email rows match by address, whatever the reason", () => {
    expect(isMe({ name: "LAN@x.vn", reason: "account" }, me, "email")).toBe(true);
    expect(isMe({ name: "lan@x.vn", reason: "env" }, me, "email")).toBe(true);
    expect(isMe({ name: "hoa@x.vn", reason: "account" }, me, "email")).toBe(false);
  });
  it("zalo rows match linked accounts by name, never env", () => {
    expect(isMe({ name: "Lan", reason: "linked" }, me, "zalo")).toBe(true);
    expect(isMe({ name: "Lan", reason: "env" }, me, "zalo")).toBe(false);
  });
});
