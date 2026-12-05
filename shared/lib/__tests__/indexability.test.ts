import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isNoindex } from "@/shared/lib/indexability";

function api(body: unknown, status = 200) {
  const fetch = vi.fn(async (_url: string) => Response.json(body, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

beforeEach(() => vi.stubEnv("GO_API_URL", "http://go"));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("isNoindex", () => {
  it("asks the API about exactly this path", async () => {
    const fetch = api({ index: false, reason: "hidden" });
    expect(await isNoindex("/san-pham/a")).toBe(true);
    expect(fetch.mock.calls[0][0]).toBe("http://go/indexability?path=%2Fsan-pham%2Fa");
  });

  it("indexes what the API says to index", async () => {
    api({ index: true });
    expect(await isNoindex("/san-pham/a")).toBe(false);
  });

  // Guessing either way would put a wrong robots tag in front of Google.
  it("throws when the API fails", async () => {
    api({ message: "boom" }, 500);
    await expect(isNoindex("/san-pham/a")).rejects.toThrow();
  });
});
