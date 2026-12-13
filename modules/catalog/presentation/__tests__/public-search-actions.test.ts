import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { publicSearchAction } from "../public-search-actions";

const fetchMock = vi.fn();
const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

beforeEach(() => {
  process.env.GO_API_URL = "http://go.test";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("publicSearchAction: gọi GET /search của elc-go (elc-temp#245)", () => {
  it("gọi /search?q= (có mã hoá) và trả đúng các dòng", async () => {
    fetchMock.mockResolvedValue(ok([
      { kind: "product", id: "1", title: "Daikin FCNQ18MV1", meta: "Daikin", path: "/san-pham/a" },
      { kind: "page", id: "2", title: "Bảo hành", path: "/bao-hanh" },
    ]));
    const rows = await publicSearchAction("  âm trần ");
    expect(fetchMock.mock.calls[0][0]).toBe("http://go.test/search?q=%C3%A2m%20tr%E1%BA%A7n");
    expect(rows).toEqual([
      { kind: "product", id: "1", title: "Daikin FCNQ18MV1", meta: "Daikin", path: "/san-pham/a" },
      { kind: "page", id: "2", title: "Bảo hành", path: "/bao-hanh" },
    ]);
  });

  it("q ngắn hơn 2 ký tự: trả [] và không gọi API", async () => {
    expect(await publicSearchAction("a")).toEqual([]);
    expect(await publicSearchAction("  ")).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("bỏ dòng có kind lạ (ví dụ brand) hoặc hỏng; giữ 7 kind hợp lệ", async () => {
    const kinds = ["product", "category", "service", "project", "branch", "page", "news"];
    fetchMock.mockResolvedValue(ok([
      ...kinds.map((kind, i) => ({ kind, id: String(i), title: `T${i}`, path: `/p/${i}` })),
      { kind: "brand", id: "x", title: "Daikin", path: "/thuong-hieu/daikin" },
      { kind: "product", id: "", title: "thiếu id", path: "/a" },
      { kind: "product", id: "y", title: "", path: "/a" },
      { kind: "product", id: "z", title: "path lạ", path: "https://evil.example" },
      { kind: "product", id: "w", title: "path lạ 2", path: "//evil.example" },
      null,
      "chuỗi",
    ]));
    const rows = await publicSearchAction("daikin");
    expect(rows.map((r) => r.kind)).toEqual(kinds);
  });

  it("API trả lỗi (429, 500): trả [] chứ không ném", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 429, json: async () => ({}) });
    expect(await publicSearchAction("daikin")).toEqual([]);
  });

  it("mạng lỗi hoặc timeout: trả []", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNREFUSED"));
    expect(await publicSearchAction("daikin")).toEqual([]);
  });

  it("JSON không phải mảng: trả []", async () => {
    fetchMock.mockResolvedValue(ok({ message: "lỗi" }));
    expect(await publicSearchAction("daikin")).toEqual([]);
  });

  it("chưa cấu hình GO_API_URL: trả [] không gọi mạng", async () => {
    delete process.env.GO_API_URL;
    expect(await publicSearchAction("daikin")).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
