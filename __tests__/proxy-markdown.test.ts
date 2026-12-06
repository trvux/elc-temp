import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

const sharedProxy = vi.fn();
vi.mock("@/shared/proxy", () => ({ proxy: (r: NextRequest) => sharedProxy(r) }));
vi.mock("@/shared/lib/attribution-capture", () => ({ captureAttribution: vi.fn() }));

const routeRequest = vi.fn();
let note: string | null = null;
vi.mock("@/shared/lib/routing/route", async (original) => ({
  ...(await original<typeof import("@/shared/lib/routing/route")>()),
  routeWithNote: (r: NextRequest) => ({ response: routeRequest(r), note }),
}));

import { proxy } from "@/proxy";

function req(path: string, accept?: string, method = "GET") {
  return new NextRequest(`https://dienmayelc.com.vn${path}`, {
    method,
    headers: accept ? { accept } : {},
  });
}

beforeEach(() => {
  routeRequest.mockReset().mockReturnValue(null);
  note = null;
  sharedProxy.mockReset();
  sharedProxy.mockImplementation(async () => NextResponse.next());
});

describe("proxy markdown negotiation", () => {
  it("names a path that cannot be decoded 400;bad-encoding, and only with a note", async () => {
    note = "pass;unknown;v=abc";
    const bad = await proxy(req("/%E0%A4%A"));
    expect([bad.status, bad.headers.get("x-elc-route")]).toEqual([400, "400;bad-encoding;v=abc"]);
    note = null;
    expect((await proxy(req("/%E0%A4%A"))).headers.get("x-elc-route")).toBeNull();
  });

  it("lets the answer through when the header cannot be set", async () => {
    note = "pass;live;v=abc";
    const frozen = new NextResponse("ok");
    vi.spyOn(frozen.headers, "set").mockImplementation(() => {
      throw new TypeError("immutable");
    });
    sharedProxy.mockResolvedValue(frozen);
    expect(await proxy(req("/san-pham/abc"))).toBe(frozen);
  });

  it("puts the router's note on whatever answer goes on, and nothing without a note", async () => {
    note = "pass;live;v=abc";
    const header = async (path: string, accept?: string) => (await proxy(req(path, accept))).headers.get("x-elc-route");
    expect(await header("/san-pham/abc")).toBe("pass;live;v=abc");
    expect(await header("/san-pham/abc", "text/markdown")).toBe("pass;live;v=abc");
    expect(await header("/dich-vu/abc.md")).toBe("pass;live;v=abc");
    expect(await header("/logo.svg")).toBe("pass;live;v=abc");
    note = null;
    expect(await header("/san-pham/abc")).toBeNull();
  });

  it("asks the router first, and answers with what it says", async () => {
    const gone = new NextResponse(null, { status: 410 });
    routeRequest.mockReturnValue(gone);
    expect(await proxy(req("/dich-vu/abc.md"))).toBe(gone);
    expect(await proxy(req("/logo.svg"))).toBe(gone);
    expect(sharedProxy).not.toHaveBeenCalled();
  });

  it("stops at the router for a file: no session, no Markdown", async () => {
    for (const path of ["/file.svg?gclid=1", "/favicon.ico", "/san-pham/x.png"]) {
      const res = await proxy(req(path, "text/markdown"));
      expect([res.headers.get("x-middleware-rewrite"), res.headers.get("vary")], path).toEqual([null, null]);
    }
    expect(routeRequest).toHaveBeenCalledTimes(3);
    expect(sharedProxy).not.toHaveBeenCalled();
  });

  it("rewrites / to the markdown handler when Accept prefers markdown", async () => {
    const res = await proxy(req("/", "text/markdown"));
    // The rewrite target is always plain http: the Node server never speaks TLS itself.
    expect(res.headers.get("x-middleware-rewrite")).toBe(
      "http://dienmayelc.com.vn/agent-md/home",
    );
    expect(sharedProxy).not.toHaveBeenCalled();
  });

  it("rewrites section pages, detail pages and the .md suffix to /agent-md", async () => {
    const rewrite = async (path: string, accept?: string) =>
      (await proxy(req(path, accept))).headers.get("x-middleware-rewrite");
    expect(await rewrite("/san-pham", "text/markdown")).toBe("http://dienmayelc.com.vn/agent-md/san-pham");
    expect(await rewrite("/san-pham/abc", "text/markdown")).toBe("http://dienmayelc.com.vn/agent-md/san-pham/abc");
    expect(await rewrite("/dich-vu/abc.md")).toBe("http://dienmayelc.com.vn/agent-md/dich-vu/abc");
    expect(await rewrite("/index.md")).toBe("http://dienmayelc.com.vn/agent-md/home");
  });

  it("keeps the rewrite http even when a proxy forwards X-Forwarded-Proto: https", async () => {
    // Regression: behind Cloudflare/nginx request.url is https://, and an https rewrite target made
    // Next proxy to itself over TLS (EPROTO -> 500) for every Markdown request on prod.
    const forwarded = new NextRequest("https://dienmayelc.com.vn/san-pham/abc", {
      headers: { accept: "text/markdown", "x-forwarded-proto": "https" },
    });
    const res = await proxy(forwarded);
    expect(res.headers.get("x-middleware-rewrite")).toMatch(/^http:\/\//);
  });

  it("keeps serving HTML for text/html and adds Vary: Accept", async () => {
    const res = await proxy(req("/", "text/html"));
    expect(res.headers.get("x-middleware-rewrite")).toBeNull();
    expect(sharedProxy).toHaveBeenCalled();
    expect(res.headers.get("vary")).toContain("Accept");
  });

  it("does not add Vary or rewrite on other paths", async () => {
    // /login has no Markdown representation, so Accept: text/markdown must not change anything.
    const res = await proxy(req("/login", "text/markdown"));
    expect(res.headers.get("x-middleware-rewrite")).toBeNull();
    expect(res.headers.get("vary")).toBeNull();
  });

  it("rewrites any CMS page slug (Accept or .md), but not reserved routes", async () => {
    const rewrite = async (path: string, accept?: string) =>
      (await proxy(req(path, accept))).headers.get("x-middleware-rewrite");
    expect(await rewrite("/trang-moi-tao", "text/markdown")).toBe("http://dienmayelc.com.vn/agent-md/trang/trang-moi-tao");
    expect(await rewrite("/trang-moi-tao.md")).toBe("http://dienmayelc.com.vn/agent-md/trang/trang-moi-tao");
    expect(await rewrite("/trang-moi-tao")).toBeNull();
    expect(await rewrite("/form", "text/markdown")).toBe("http://dienmayelc.com.vn/agent-md/form");
    expect(await rewrite("/form.md")).toBe("http://dienmayelc.com.vn/agent-md/form");
    for (const p of ["/login", "/admin", "/api", "/about", "/magic-link"]) {
      expect(await rewrite(p, "text/markdown"), p).toBeNull();
    }
  });

  it("does not rewrite non-read methods", async () => {
    const res = await proxy(req("/", "text/markdown", "POST"));
    expect(res.headers.get("x-middleware-rewrite")).toBeNull();
  });

  it("lets internal markdown handlers through without session logic", async () => {
    await proxy(req("/agent-md/home"));
    expect(sharedProxy).not.toHaveBeenCalled();
  });
});
