import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cookieValue = vi.hoisted(() => ({ v: undefined as string | undefined }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (cookieValue.v ? { value: cookieValue.v } : undefined) }) }));
vi.mock("@/modules/auth/presentation/components/MagicLinkClient", () => ({
  // Giống bản thật: giao diện cũ tự có <main>, giao diện mới chỉ trả khối trạng thái có h1.
  MagicLinkClient: ({ rex }: { rex?: boolean }) =>
    rex ? <h1>Đang đăng nhập</h1> : <main><p>Đang đăng nhập...</p></main>,
}));

import MagicLinkPage from "../page";

async function html(): Promise<string> {
  return renderToStaticMarkup(await MagicLinkPage());
}

describe("/magic-link: landmark", () => {
  beforeEach(() => {
    cookieValue.v = undefined;
  });

  it("giao diện mới: đúng một <main> bọc <h1>", async () => {
    const out = await html();
    expect(out.match(/<main[\s>]/g)).toHaveLength(1);
    expect(out).toMatch(/<main[^>]*>.*<h1>/);
  });

  it("giao diện cũ (cookie public_ui=old): vẫn đúng một <main>", async () => {
    cookieValue.v = "old";
    expect((await html()).match(/<main[\s>]/g)).toHaveLength(1);
  });
});
