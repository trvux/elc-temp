import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

import { MagicLinkStatusRex } from "../magic-link-status";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => vi.restoreAllMocks());

describe("MagicLinkStatusRex: nút-liên kết", () => {
  it.each(["invalid", "error"] as const)("trạng thái %s: liên kết về /login, không báo lỗi Base UI", (state) => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const host = document.createElement("div");
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<MagicLinkStatusRex state={state} />));
    expect(host.querySelector("a[href='/login']")).not.toBeNull();
    expect(host.querySelector("button")).toBeNull();
    expect(errors.mock.calls.flat().join(" ")).not.toMatch(/nativeButton|native <button>/);
    act(() => root.unmount());
    host.remove();
  });
});
