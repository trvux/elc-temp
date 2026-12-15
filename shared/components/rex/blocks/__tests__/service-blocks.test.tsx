import { act, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const track = vi.fn();
const toastSuccess = vi.fn();
vi.mock("@/modules/inquiry", () => ({ trackContactClick: (a: unknown) => track(a) }));
vi.mock("sonner", () => ({ toast: { success: (...a: unknown[]) => toastSuccess(...a), error: vi.fn() } }));
vi.mock("@/shared/providers/contact-provider", () => ({ useContacts: () => [{ type: "zalo", isActive: true, href: "https://zalo.me/123" }] }));

import { ServiceDirectorCard } from "../service-director-card";
import { ServiceZaloButton } from "../service-zalo-button";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root | undefined;
let host: HTMLElement | undefined;
function mount(el: ReactElement): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root!.render(el));
  return host;
}
afterEach(() => { act(() => root?.unmount()); host?.remove(); root = undefined; track.mockClear(); toastSuccess.mockClear(); });

const OLD = /\b(type-(headline|title|heading|body|label|legal|caption|body-strong|body-sm)|animate-fade-in-up|text-\[|max-w-\[)/;

describe("ServiceZaloButton (Rex)", () => {
  const props = { id: "s1", title: "Lắp đặt", slug: "lap-dat", line: "thi-cong" as const, briefPrompts: ["Diện tích"], placement: "detail-hero" as const };
  it("là liên kết Zalo mở tab mới, bấm thì chép nội dung, báo GA4 và nhắc dán", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const el = mount(<ServiceZaloButton {...props} />);
    const a = el.querySelector("a") as HTMLAnchorElement;
    expect(a.href).toBe("https://zalo.me/123");
    expect(a.target).toBe("_blank");
    expect(a.rel).toContain("noopener");
    await act(async () => { a.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })); });
    expect(writeText).toHaveBeenCalled();
    expect(toastSuccess).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith(expect.objectContaining({ channel: "zalo", leadType: "service", entityId: "s1", context: expect.objectContaining({ serviceSlug: "lap-dat", ctaPlacement: "detail-hero" }) }));
  });
  it("không dùng lớp cũ", () => {
    expect(renderToStaticMarkup(<ServiceZaloButton {...props} label="Chat" className="w-full" />)).not.toMatch(OLD);
  });
});

describe("ServiceDirectorCard (Rex)", () => {
  it("giữ JSON-LD người đại diện, ảnh có alt, không lớp cũ", () => {
    const html = renderToStaticMarkup(<ServiceDirectorCard />);
    expect(html).toContain("application/ld+json");
    expect(html).toContain('aria-label="Người đại diện Điện máy ELC"');
    expect(html).not.toMatch(OLD);
  });
});
