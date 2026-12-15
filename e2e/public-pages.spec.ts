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

// Bàn phím ảo che ô cuối: ở 390px (cao 480 mô phỏng bàn phím), phần tử tương tác cuối
// cùng khách phải bấm phải cuộn tới và bấm được.
const TAP = "button, a[href], input, textarea, select";

async function lastTappable(page: Page) {
  // Chỉ lấy phần tử hiện thật, không disabled; ô bẫy (visibility:hidden) tự bị loại.
  const all = page.locator(`${TAP}`).filter({ visible: true });
  const n = await all.count();
  for (let i = n - 1; i >= 0; i--) {
    const el = all.nth(i);
    if (await el.isEnabled()) return el;
  }
  return null;
}

async function expectLastReachable(page: Page) {
  const last = await lastTappable(page);
  expect(last, "có phần tử bấm được").not.toBeNull();
  await last!.scrollIntoViewIfNeeded({ timeout: 10_000 });
  const box = await last!.boundingBox();
  expect(box, "phần tử cuối có kích thước").not.toBeNull();
  const vh = page.viewportSize()!.height;
  expect(box!.y + box!.height, "phần tử cuối nằm trong màn hình").toBeLessThanOrEqual(vh);
  expect(box!.y, "phần tử cuối không nằm trên mép trên").toBeGreaterThanOrEqual(0);
  await last!.click({ trial: true, timeout: 10_000 });
}

for (const p of ["/form", "/login"]) {
  test(`${p} ô cuối bấm được ở 390px`, async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 480 }, hasTouch: true, isMobile: true });
    try {
      const page = await ctx.newPage();
      await page.goto(p, { waitUntil: "networkidle" });
      if (p === "/login") {
        const last = page
          .locator("input:visible:not([disabled]), textarea:visible:not([disabled]), select:visible:not([disabled])")
          .last();
        await last.scrollIntoViewIfNeeded({ timeout: 10_000 });
        const box = await last.boundingBox();
        expect(box, "ô cuối có kích thước").not.toBeNull();
        expect(box!.y + box!.height, "ô cuối nằm trong màn hình").toBeLessThanOrEqual(page.viewportSize()!.height);
        await last.click({ timeout: 10_000 });
      } else {
        await expectLastReachable(page);
      }
    } finally {
      await ctx.close();
    }
  });
}

// Đi một bước vào /form: nếu bước kế có ô nhập thì ô nhập cuối cũng phải cuộn tới được.
// Các bước chọn danh mục cần dữ liệu thật; không có ô nhập thì bỏ qua, không làm đỏ.
test("/form sau một lựa chọn, phần tử cuối vẫn bấm được ở 390px", async ({ browser }) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 480 }, hasTouch: true, isMobile: true });
  try {
    const page = await ctx.newPage();
    await page.goto("/form", { waitUntil: "networkidle" });
    await page.getByRole("group").getByRole("button").first().click({ timeout: 10_000 });
    await page.waitForTimeout(800);
    const hasInput = await page.locator("input:visible:not([disabled]), textarea:visible:not([disabled])").count();
    test.skip(hasInput === 0, "bước kế không có ô nhập khi chưa có dữ liệu thật");
    await expectLastReachable(page);
  } finally {
    await ctx.close();
  }
});
