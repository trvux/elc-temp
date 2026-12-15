import { expect, test, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { discoverDetailRoutes, LIST_ROUTES, STATIC_ROUTES, type Route } from "./routes";

const WIDTHS = [390, 820, 1280] as const;
const SCHEMES = ["light", "dark"] as const;
const SCREENS = path.join(__dirname, "__screens__");

// Lỗi console của bên thứ ba / môi trường không phải lỗi giao diện.
const IGNORED_CONSOLE = [/Failed to load resource/i, /googletagmanager|google-analytics|gsi\/client/i];

function attachConsole(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && !IGNORED_CONSOLE.some((r) => r.test(m.text()))) errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
}

async function check(page: Page, route: Route, width: number, scheme: string, ui: "new" | "old") {
  const errors = attachConsole(page);
  const res = await page.goto(route.path, { waitUntil: "networkidle" });
  expect(res?.status(), `${route.path} HTTP`).toBe(200);
  await expect(page.locator("main").first(), "landmark main").toBeVisible();
  expect(await page.locator("h1:visible").count(), "số <h1>").toBe(1);
  const overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(overflow.sw, `cuộn ngang ${width}px ${scheme}`).toBeLessThanOrEqual(overflow.iw);
  expect(errors, "console error").toEqual([]);
  if (ui === "new") {
    fs.mkdirSync(SCREENS, { recursive: true });
    await page.screenshot({ path: path.join(SCREENS, `${route.name}-${width}-${scheme}.png`), fullPage: true });
  }
}

function suite(routes: Route[]) {
  for (const route of routes) {
    for (const scheme of SCHEMES) {
      for (const width of WIDTHS) {
        test(`${route.name} @${width} ${scheme}`, async ({ browser }) => {
          const ctx = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: scheme });
          try {
            await check(await ctx.newPage(), route, width, scheme, "new");
          } finally {
            await ctx.close();
          }
        });
      }
    }
    test(`${route.name} giao diện cũ (public_ui=old)`, async ({ browser, baseURL }) => {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.addCookies([{ name: "public_ui", value: "old", url: baseURL! }]);
      try {
        const page = await ctx.newPage();
        const res = await page.goto(route.path, { waitUntil: "networkidle" });
        expect(res?.status()).toBe(200);
        await expect(page.locator("body")).toBeVisible();
        const o = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
        expect(o, "cuộn ngang ở giao diện cũ").toBe(true);
      } finally {
        await ctx.close();
      }
    });
  }
}

test.describe("trang không cần dữ liệu", () => suite(STATIC_ROUTES));
test.describe("trang danh sách (cần Go API)", () => suite(LIST_ROUTES));

test.describe("trang chi tiết (slug thật từ sitemap)", () => {
  let routes: Route[] = [];
  test.beforeAll(async ({ playwright, baseURL }) => {
    const request = await playwright.request.newContext({ baseURL });
    routes = await discoverDetailRoutes(request);
    await request.dispose();
  });
  test("tìm được slug thật trong sitemap", () => {
    test.skip(routes.length === 0, "sitemap không có dữ liệu (Go API không chạy) — không kiểm được trang chi tiết");
    expect(routes.length).toBeGreaterThan(0);
  });
  for (const prefix of ["san-pham", "dich-vu", "du-an", "tin-tuc", "thong-tin", "slug-goc"]) {
    test(`${prefix} chi tiết`, async ({ browser }) => {
      const route = routes.find((r) => r.name.startsWith(prefix));
      test.skip(!route, `sitemap không có đường dẫn cho ${prefix}`);
      for (const scheme of SCHEMES) {
        for (const width of WIDTHS) {
          const ctx = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: scheme });
          try {
            await check(await ctx.newPage(), route!, width, scheme, "new");
          } finally {
            await ctx.close();
          }
        }
      }
    });
  }
});

// Bàn phím ảo che ô cuối: ở 390px, ô nhập cuối cùng phải cuộn tới và bấm được.
for (const p of ["/form", "/login"]) {
  test(`${p} ô cuối bấm được ở 390px`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 480 }, hasTouch: true, isMobile: true });
    try {
      const page = await ctx.newPage();
      await page.goto(p, { waitUntil: "networkidle" });
      const last = page
        .locator("input:visible:not([disabled]), textarea:visible:not([disabled]), select:visible:not([disabled])")
        .last();
      await last.scrollIntoViewIfNeeded();
      const box = await last.boundingBox();
      expect(box, "ô cuối có kích thước").not.toBeNull();
      const vh = page.viewportSize()!.height;
      expect(box!.y + box!.height, "ô cuối nằm trong màn hình").toBeLessThanOrEqual(vh);
      await last.click({ timeout: 5000 });
    } finally {
      await ctx.close();
    }
  });
}
