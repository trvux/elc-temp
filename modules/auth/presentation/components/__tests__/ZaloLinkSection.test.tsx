import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const actions = vi.hoisted(() => ({
  createZaloLinkCodeAction: vi.fn(),
  checkZaloLinkAction: vi.fn(),
  getZaloLinkStatusAction: vi.fn(),
  unlinkZaloAction: vi.fn(),
}));
vi.mock("../../zaloActions", () => actions);

import type { ZaloLinkStatus, ZaloResult } from "../../../domain/zalo";
import ZaloLinkSection, { HIDDEN_PAUSE_MS, MIN_ROUND_MS } from "../ZaloLinkSection";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const NOW = new Date("2026-12-07T10:00:00Z");
const unlinked: ZaloResult<ZaloLinkStatus> = { data: { linked: false, displayName: "" }, error: null, status: 200 };
const linked: ZaloResult<ZaloLinkStatus> = { data: { linked: true, displayName: "Vũ" }, error: null, status: 200 };
const fail = (status: number, error: string) => ({ data: null, error, status });
const codeOk = (botUrl: string | null = "https://zalo.me/elcbot") => ({
  data: { code: "ELC-ABCD1234", expiresInMs: 600_000, botUrl },
  error: null,
  status: 200,
});

let container: HTMLDivElement;
let root: Root;

async function render(props: Partial<Parameters<typeof ZaloLinkSection>[0]> = {}) {
  await act(async () => {
    root.render(<ZaloLinkSection role="admin" initialStatus={unlinked} {...props} />);
  });
}
const text = () => container.textContent ?? "";
function button(label: string): HTMLButtonElement | undefined {
  return [...container.querySelectorAll("button")].find((b) => b.textContent?.includes(label));
}
async function click(label: string) {
  const b = button(label);
  if (!b) throw new Error(`no button "${label}" in: ${text()}`);
  await act(async () => {
    b.click();
  });
}

/** A check that never ends, like a long-poll in progress. */
const pending = () => new Promise<ZaloResult<ZaloLinkStatus>>(() => {});

/** Lets the wait loop take its next turn (promises, then the short pause between rounds). */
async function settle(ms = MIN_ROUND_MS) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
  document.dispatchEvent(new Event("visibilitychange"));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "setTimeout", "clearTimeout", "Date"], now: NOW });
  Object.values(actions).forEach((fn) => fn.mockReset());
  // After a code is shown the page waits on its own; by default that wait does not end.
  actions.checkZaloLinkAction.mockImplementation(pending);
  setVisibility("visible");
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("who sees it", () => {
  it.each(["admin", "super_admin"] as const)("tells %s about leads and system alerts", async (role) => {
    await render({ role });
    expect(text()).toContain("Nhận thông báo Zalo");
    expect(text()).toContain("tin khách mới và cảnh báo hệ thống");
  });

  it("shows a user the section, without promising system alerts", async () => {
    await render({ role: "user" });
    expect(text()).toContain("tin khách mới");
    expect(text()).not.toContain("cảnh báo");
    expect(button("Lấy mã")).toBeDefined();
  });

  it("shows nothing to member", async () => {
    await render({ role: "member" });
    expect(container.innerHTML).toBe("");
  });
});

describe("before any click", () => {
  it("calls no API, and offers to get a code", async () => {
    await render();
    expect(Object.values(actions).every((fn) => fn.mock.calls.length === 0)).toBe(true);
    expect(button("Lấy mã")).toBeDefined();
    expect(text()).not.toContain("ELC-");
  });

  it("shows the name when already linked, with a cancel button", async () => {
    await render({ initialStatus: linked });
    expect(text()).toContain("Đã gắn với Zalo: Vũ");
    expect(button("Huỷ nhận thông báo")).toBeDefined();
    expect(button("Lấy mã")).toBeUndefined();
  });

  it("says Zalo is not set up (503) and offers no button", async () => {
    await render({ initialStatus: fail(503, "Chưa cấu hình Zalo trên máy chủ") });
    expect(text()).toContain("Chưa cấu hình Zalo trên máy chủ");
    expect(button("Lấy mã")).toBeUndefined();
  });

  it("does not say 'not linked' when the status could not be read, and lets the admin retry", async () => {
    await render({ initialStatus: fail(0, "Không kết nối được máy chủ") });
    expect(text()).toContain("Không kết nối được máy chủ");
    expect(text()).toContain("Không biết");
    expect(text()).not.toContain("Chưa gắn Zalo");
    expect(button("Lấy mã")).toBeUndefined();
    actions.getZaloLinkStatusAction.mockResolvedValue(linked);
    await click("Thử lại");
    expect(actions.getZaloLinkStatusAction).toHaveBeenCalledTimes(1);
    expect(text()).toContain("Đã gắn với Zalo: Vũ");
    expect(container.querySelector('[role="alert"]')).toBeNull();
  });

  it.each([401, 500, 502])("treats a failed first read (%i) as unknown too", async (status) => {
    await render({ initialStatus: fail(status, "lỗi") });
    expect(text()).not.toContain("Chưa gắn Zalo");
    expect(button("Thử lại")).toBeDefined();
  });

  it("goes to 'not linked' when a retry finds no link", async () => {
    await render({ initialStatus: fail(500, "lỗi") });
    actions.getZaloLinkStatusAction.mockResolvedValue(unlinked);
    await click("Thử lại");
    expect(text()).toContain("Chưa gắn Zalo");
    expect(button("Lấy mã")).toBeDefined();
  });

  it("keeps the error and the retry button when the retry fails", async () => {
    await render({ initialStatus: fail(500, "lỗi một") });
    actions.getZaloLinkStatusAction.mockResolvedValue(fail(502, "Zalo đang báo lỗi"));
    await click("Thử lại");
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Zalo đang báo lỗi");
    expect(button("Thử lại")).toBeDefined();
  });
});

describe("getting a code", () => {
  it("shows the code, a link to the bot, and the time left", async () => {
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
    await render();
    await click("Lấy mã");
    expect(text()).toContain("ELC-ABCD1234");
    expect(text()).toContain("10:00");
    const link = container.querySelector("a") as HTMLAnchorElement;
    expect(link.href).toBe("https://zalo.me/elcbot");
    expect(text()).not.toContain("Mở bot Zalo: Mở bot Zalo");
    expect(link.rel).toContain("noopener");
    expect(link.target).toBe("_blank");
  });

  it("counts down, then says the code expired and offers a new one", async () => {
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
    await render();
    await click("Lấy mã");
    await act(async () => {
      vi.advanceTimersByTime(65_000);
    });
    expect(text()).toContain("8:55");
    await act(async () => {
      vi.advanceTimersByTime(10 * 60_000);
    });
    expect(text()).toContain("Mã đã hết hạn");
    expect(button("Chờ lại")).toBeUndefined();
    expect(text()).not.toContain("Đang chờ tin nhắn");
    expect(button("Lấy mã mới")).toBeDefined();
  });

  it("counts from when the code arrived, not from the server's clock", async () => {
    // Go says the code lives 10 min; this machine's clock being off must not change that.
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
    await render();
    await click("Lấy mã");
    expect(text()).toContain("10:00");
  });

  it("stops the timer once the code expired", async () => {
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
    await render();
    await click("Lấy mã");
    await act(async () => {
      vi.advanceTimersByTime(11 * 60_000);
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("tells the admin to press Follow, then send the code", async () => {
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
    await render();
    await click("Lấy mã");
    expect(text()).toContain("Bấm Follow");
  });

  it("does not make a link out of a bot_url that is not a zalo.me address", async () => {
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk("javascript:alert(1)"));
    await render();
    await click("Lấy mã");
    expect(container.querySelector("a")).toBeNull();
    expect(text()).toContain("ELC-ABCD1234");
  });

  it("works without a bot link", async () => {
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk(null));
    await render();
    await click("Lấy mã");
    expect(container.querySelector("a")).toBeNull();
    expect(text()).toContain("ELC-ABCD1234");
  });

  it("keeps the code out of storage, the URL and the console", async () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    const logs = [vi.spyOn(console, "log"), vi.spyOn(console, "info"), vi.spyOn(console, "warn"), vi.spyOn(console, "error")];
    const href = window.location.href;
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
    actions.checkZaloLinkAction.mockResolvedValue(linked);
    await render();
    await click("Lấy mã");
    await settle();
    expect(setItem).not.toHaveBeenCalled();
    expect(window.location.href).toBe(href);
    for (const spy of logs) expect(JSON.stringify(spy.mock.calls)).not.toContain("ELC-ABCD1234");
  });
});

describe("waiting for the message", () => {
  beforeEach(() => {
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
  });

  it("starts waiting as soon as the code is shown, with no click", async () => {
    await render();
    await click("Lấy mã");
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(1);
    expect(text()).toContain("Đang chờ tin nhắn. Nhắn mã cho bot ngay bây giờ");
    expect(button("Chờ lại")).toBeUndefined();
    expect(button("Huỷ")?.disabled).toBe(false);
  });

  it("asks again after each empty wait, and links without a click when the message comes", async () => {
    actions.checkZaloLinkAction
      .mockResolvedValueOnce(unlinked)
      .mockResolvedValueOnce(unlinked)
      .mockResolvedValueOnce(linked);
    await render();
    await click("Lấy mã");
    await settle();
    await settle();
    await settle();
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(3);
    expect(text()).toContain("Đã gắn với Zalo: Vũ");
    expect(text()).not.toContain("ELC-ABCD1234");
    await settle();
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(3);
  });

  it("starts the next wait at once when the last one took its full time", async () => {
    let finish: (v: ZaloResult<ZaloLinkStatus>) => void = () => {};
    actions.checkZaloLinkAction.mockImplementationOnce(() => new Promise((r) => (finish = r)));
    await render();
    await click("Lấy mã");
    vi.setSystemTime(Date.now() + 25_000); // Go held the wait for 25 s
    await act(async () => finish(unlinked));
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(2);
  });

  it("does not spin when Go answers at once", async () => {
    actions.checkZaloLinkAction.mockResolvedValue(unlinked);
    await render();
    await click("Lấy mã");
    await settle(10 * MIN_ROUND_MS);
    expect(actions.checkZaloLinkAction.mock.calls.length).toBeLessThanOrEqual(11);
  });

  it("stops asking once the code has expired", async () => {
    actions.checkZaloLinkAction.mockResolvedValue(unlinked);
    await render();
    await click("Lấy mã");
    await settle(11 * 60_000);
    const calls = actions.checkZaloLinkAction.mock.calls.length;
    expect(text()).toContain("Mã đã hết hạn");
    await settle(5 * 60_000);
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(calls);
    expect(text()).not.toContain("Đang chờ tin nhắn");
  });

  it("stops asking when Huỷ is pressed, even mid-wait", async () => {
    let finish: (v: ZaloResult<ZaloLinkStatus>) => void = () => {};
    actions.checkZaloLinkAction.mockImplementationOnce(() => new Promise((r) => (finish = r)));
    actions.getZaloLinkStatusAction.mockResolvedValue(unlinked);
    actions.unlinkZaloAction.mockResolvedValue(unlinked);
    await render();
    await click("Lấy mã");
    await click("Huỷ");
    await act(async () => finish(unlinked));
    await settle(60_000);
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(1);
    expect(button("Lấy mã")).toBeDefined();
  });

  it("stops asking when the page goes away", async () => {
    let finish: (v: ZaloResult<ZaloLinkStatus>) => void = () => {};
    actions.checkZaloLinkAction.mockImplementationOnce(() => new Promise((r) => (finish = r)));
    await render();
    await click("Lấy mã");
    await act(async () => root.unmount());
    await act(async () => finish(unlinked));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(1);
    root = createRoot(container);
  });

  it.each([
    [429, "Bạn thao tác quá nhiều lần"],
    [502, "Zalo đang báo lỗi"],
    [504, "Zalo trả lời quá chậm"],
  ])("stops on %i, shows the message, keeps the code, and waits again on Chờ lại", async (status, message) => {
    actions.checkZaloLinkAction.mockResolvedValueOnce(fail(status, `${message}, chi tiết`));
    await render();
    await click("Lấy mã");
    await settle(60_000);
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(1);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(message);
    expect(text()).toContain("ELC-ABCD1234");
    expect(text()).not.toContain("Đang chờ tin nhắn");
    actions.checkZaloLinkAction.mockResolvedValueOnce(linked);
    await click("Chờ lại");
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(2);
    expect(text()).toContain("Đã gắn với Zalo: Vũ");
  });

  it("shows an error and Chờ lại when the action itself rejects, with no unhandled rejection", async () => {
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    actions.checkZaloLinkAction.mockRejectedValueOnce(new Error("network down"));
    await render();
    await click("Lấy mã");
    await settle(60_000);
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Không kết nối được");
    expect(button("Chờ lại")).toBeDefined();
    expect(text()).not.toContain("Đang chờ tin nhắn");
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(1);
    process.off("unhandledRejection", unhandled);
    expect(unhandled).not.toHaveBeenCalled();
  });

  it("hides Chờ lại while the cancel is running", async () => {
    actions.checkZaloLinkAction.mockResolvedValueOnce(fail(502, "Zalo đang báo lỗi"));
    actions.getZaloLinkStatusAction.mockReturnValue(pending());
    await render();
    await click("Lấy mã");
    await settle(1_000);
    expect(button("Chờ lại")).toBeDefined();
    await click("Huỷ");
    expect(button("Chờ lại")).toBeUndefined();
  });

  it("keeps waiting while the tab is hidden for a short while (the admin is in Zalo)", async () => {
    actions.checkZaloLinkAction.mockResolvedValue(unlinked);
    await render();
    await click("Lấy mã");
    setVisibility("hidden");
    const before = actions.checkZaloLinkAction.mock.calls.length;
    await settle(30_000);
    expect(actions.checkZaloLinkAction.mock.calls.length).toBeGreaterThan(before);
  });

  it("pauses after the tab has been hidden a long time, and waits again when it is seen", async () => {
    actions.checkZaloLinkAction.mockResolvedValue(unlinked);
    await render();
    await click("Lấy mã");
    setVisibility("hidden");
    await settle(HIDDEN_PAUSE_MS + MIN_ROUND_MS);
    const paused = actions.checkZaloLinkAction.mock.calls.length;
    await settle(60_000);
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(paused);
    await act(async () => setVisibility("visible"));
    expect(actions.checkZaloLinkAction).toHaveBeenCalledTimes(paused + 1);
  });

  it("drops the form when Zalo turns out not to be set up (503)", async () => {
    actions.checkZaloLinkAction.mockResolvedValue(fail(503, "Chưa cấu hình Zalo trên máy chủ"));
    await render();
    await click("Lấy mã");
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Chưa cấu hình Zalo");
    expect(button("Chờ lại")).toBeUndefined();
  });

  it("shows an error from creating the code", async () => {
    actions.createZaloLinkCodeAction.mockResolvedValue(fail(429, "Bạn thao tác quá nhiều lần"));
    await render();
    await click("Lấy mã");
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("quá nhiều lần");
    expect(button("Lấy mã")).toBeDefined();
    expect(actions.checkZaloLinkAction).not.toHaveBeenCalled();
  });
});

describe("cancelling", () => {
  it("voids a waiting code and goes back to the start", async () => {
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
    actions.getZaloLinkStatusAction.mockResolvedValue(unlinked);
    actions.unlinkZaloAction.mockResolvedValue(unlinked);
    await render();
    await click("Lấy mã");
    await click("Huỷ");
    expect(actions.unlinkZaloAction).toHaveBeenCalledTimes(1);
    expect(text()).not.toContain("ELC-ABCD1234");
    expect(button("Lấy mã")).toBeDefined();
  });

  it("two tabs: if the link already exists, cancelling the code must not remove it", async () => {
    // This tab still says "not linked"; another tab linked the admin in the meantime.
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
    actions.getZaloLinkStatusAction.mockResolvedValue(linked);
    await render();
    await click("Lấy mã");
    await click("Huỷ");
    expect(actions.unlinkZaloAction).not.toHaveBeenCalled();
    expect(text()).toContain("Đã gắn với Zalo: Vũ");
    expect(text()).not.toContain("ELC-ABCD1234");
  });

  it("does not remove anything when it cannot tell whether a link exists", async () => {
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
    actions.getZaloLinkStatusAction.mockResolvedValue(fail(502, "Zalo đang báo lỗi"));
    await render();
    await click("Lấy mã");
    await click("Huỷ");
    expect(actions.unlinkZaloAction).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Zalo đang báo lỗi");
    expect(text()).toContain("ELC-ABCD1234");
  });

  it("removes an existing link", async () => {
    actions.unlinkZaloAction.mockResolvedValue({ data: { linked: false, displayName: "" }, error: null, status: 204 });
    await render({ initialStatus: linked });
    await click("Huỷ nhận thông báo");
    expect(actions.unlinkZaloAction).toHaveBeenCalledTimes(1);
    expect(text()).not.toContain("Đã gắn với Zalo");
    expect(button("Lấy mã")).toBeDefined();
  });

  it("keeps the link and shows the error when removing fails", async () => {
    actions.unlinkZaloAction.mockResolvedValue(fail(502, "Zalo đang báo lỗi"));
    await render({ initialStatus: linked });
    await click("Huỷ nhận thông báo");
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Zalo đang báo lỗi");
    expect(text()).toContain("Đã gắn với Zalo: Vũ");
  });
});
