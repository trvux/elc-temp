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
import ZaloLinkSection from "../ZaloLinkSection";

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

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"], now: NOW });
  Object.values(actions).forEach((fn) => fn.mockReset());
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
  it("shows the section to admin and super_admin", async () => {
    await render({ role: "admin" });
    expect(text()).toContain("Nhận cảnh báo Zalo");
    await act(async () => root.unmount());
    root = createRoot(container);
    await render({ role: "super_admin" });
    expect(text()).toContain("Nhận cảnh báo Zalo");
  });

  it.each(["user", "member"] as const)("shows nothing to %s", async (role) => {
    await render({ role });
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
    expect(button("Huỷ nhận cảnh báo")).toBeDefined();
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
    expect(button("Kiểm tra")?.disabled).toBe(true);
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
    await click("Kiểm tra");
    expect(setItem).not.toHaveBeenCalled();
    expect(window.location.href).toBe(href);
    for (const spy of logs) expect(JSON.stringify(spy.mock.calls)).not.toContain("ELC-ABCD1234");
  });
});

describe("checking", () => {
  beforeEach(() => {
    actions.createZaloLinkCodeAction.mockResolvedValue(codeOk());
  });

  it("says who got linked", async () => {
    actions.checkZaloLinkAction.mockResolvedValue(linked);
    await render();
    await click("Lấy mã");
    await click("Kiểm tra");
    expect(text()).toContain("Đã gắn với Zalo: Vũ");
    expect(text()).not.toContain("ELC-ABCD1234");
  });

  it("tells the admin to wait while Zalo is asked, and blocks a second click", async () => {
    let finish: (v: ZaloResult<ZaloLinkStatus>) => void = () => {};
    actions.checkZaloLinkAction.mockReturnValue(new Promise((r) => (finish = r)));
    await render();
    await click("Lấy mã");
    await click("Kiểm tra");
    expect(text()).toContain("Đang hỏi Zalo");
    expect(button("Đang kiểm tra")?.disabled).toBe(true);
    await act(async () => finish(linked));
    expect(text()).toContain("Đã gắn với Zalo: Vũ");
  });

  it("keeps the code and says no message was seen yet", async () => {
    actions.checkZaloLinkAction.mockResolvedValue(unlinked);
    await render();
    await click("Lấy mã");
    await click("Kiểm tra");
    expect(text()).toContain("Chưa thấy tin nhắn");
    expect(text()).toContain("ELC-ABCD1234");
  });

  it.each([
    [429, "Bạn thao tác quá nhiều lần"],
    [502, "Zalo đang báo lỗi"],
    [504, "Zalo trả lời quá chậm"],
  ])("shows the message for %i and keeps the code", async (status, message) => {
    actions.checkZaloLinkAction.mockResolvedValue(fail(status, `${message}, chi tiết`));
    await render();
    await click("Lấy mã");
    await click("Kiểm tra");
    const alert = container.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain(message);
    expect(text()).toContain("ELC-ABCD1234");
    expect(button("Kiểm tra")?.disabled).toBe(false);
  });

  it("drops the form when Zalo turns out not to be set up (503)", async () => {
    actions.checkZaloLinkAction.mockResolvedValue(fail(503, "Chưa cấu hình Zalo trên máy chủ"));
    await render();
    await click("Lấy mã");
    await click("Kiểm tra");
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Chưa cấu hình Zalo");
    expect(button("Kiểm tra")).toBeUndefined();
  });

  it("shows an error from creating the code", async () => {
    actions.createZaloLinkCodeAction.mockResolvedValue(fail(429, "Bạn thao tác quá nhiều lần"));
    await render();
    await click("Lấy mã");
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("quá nhiều lần");
    expect(button("Lấy mã")).toBeDefined();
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
    await click("Huỷ nhận cảnh báo");
    expect(actions.unlinkZaloAction).toHaveBeenCalledTimes(1);
    expect(text()).not.toContain("Đã gắn với Zalo");
    expect(button("Lấy mã")).toBeDefined();
  });

  it("keeps the link and shows the error when removing fails", async () => {
    actions.unlinkZaloAction.mockResolvedValue(fail(502, "Zalo đang báo lỗi"));
    await render({ initialStatus: linked });
    await click("Huỷ nhận cảnh báo");
    expect(container.querySelector('[role="alert"]')?.textContent).toContain("Zalo đang báo lỗi");
    expect(text()).toContain("Đã gắn với Zalo: Vũ");
  });
});
