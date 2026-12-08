import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (name: string) => (name === "go_access_token" ? { value: "tok-123" } : undefined) }),
  headers: async () => new Headers(),
}));

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ data: [], total_count: 0 }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubEnv("GO_API_URL", "http://go.test");
  vi.resetModules();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

async function load() {
  return await import("../actions");
}

function sentHeaders(): Record<string, string> | undefined {
  expect(fetchMock).toHaveBeenCalled(); // tránh "đạt khống" khi hàm thoát sớm không gọi fetch
  return fetchMock.mock.calls[0][1]?.headers;
}

describe("đọc sản phẩm: chỉ gửi token khi admin bật withAuth", () => {
  it("danh sách mặc định không gửi Authorization (trang công khai)", async () => {
    const { getProductsAction } = await load();
    await getProductsAction({});
    expect(sentHeaders()?.Authorization).toBeUndefined();
  });

  it("danh sách với withAuth gửi Bearer token", async () => {
    const { getProductsAction } = await load();
    await getProductsAction({}, { withAuth: true });
    expect(sentHeaders()?.Authorization).toBe("Bearer tok-123");
  });

  it("chi tiết theo id: mặc định không token, withAuth có token", async () => {
    const { getProductByIdAction } = await load();
    fetchMock.mockResolvedValue(new Response("{}", { status: 404 }));
    await getProductByIdAction("p1");
    expect(sentHeaders()?.Authorization).toBeUndefined();
    fetchMock.mockClear();
    await getProductByIdAction("p1", { withAuth: true });
    expect(sentHeaders()?.Authorization).toBe("Bearer tok-123");
  });
});
