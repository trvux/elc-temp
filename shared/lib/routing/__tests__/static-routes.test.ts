// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildStaticRoutes, loadStaticRoutes } from "../static-routes";
import { routeKey } from "../table";

const ROUTES = [
  "/",
  "/san-pham",
  "/robots.txt",
  "/admin/products/[id]",
  "/agent-md/trang/[slug]",
  "/[slug]",
  "/san-pham/[slug]",
];

describe("buildStaticRoutes", () => {
  const statics = buildStaticRoutes(ROUTES, ["/logo/a.svg", "/images/máy lạnh.jpg"]);

  it("passes static routes, other dynamic routes, public files and the build's assets", () => {
    for (const key of ["/", "/san-pham", "/robots.txt", "/admin/products/12", "/agent-md/trang/x", "/logo/a.svg", "/_next/x"]) {
      expect(statics.has(key), key).toBe(true);
    }
  });

  it("leaves content slugs and unknown paths to the table", () => {
    for (const key of ["/san-pham/abc", "/abc", "/khong-co/x", "/admin/products/1/2"]) {
      expect(statics.has(key), key).toBe(false);
    }
  });

  it("matches a public file under its encoded spelling", () => {
    expect(statics.has(routeKey("/images/m%C3%A1y%20l%E1%BA%A1nh.jpg"))).toBe(true);
  });

  it("lists every route that is not a content slug, and every public file, sorted", () => {
    expect(statics.list).toEqual([...statics.list].sort());
    expect(statics.list).toContain("/admin/products/[id]");
    expect(statics.list).toContain("/logo/a.svg");
    expect(statics.list).not.toContain("/san-pham/[slug]");
    expect(statics.list).not.toContain("/[slug]");
  });
});

describe("loadStaticRoutes", () => {
  const made: string[] = [];
  afterEach(() => made.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));
  const MANIFEST = '{"/(public)/page":"/","/(public)/du-an/page":"/du-an"}';
  const build = ({ manifest = MANIFEST as string | null, publicDir = true } = {}) => {
    const root = mkdtempSync(path.join(tmpdir(), "elc-static-"));
    made.push(root);
    mkdirSync(path.join(root, ".next"));
    if (manifest !== null) writeFileSync(path.join(root, ".next/app-path-routes-manifest.json"), manifest);
    if (publicDir) {
      mkdirSync(path.join(root, "public/brands"), { recursive: true });
      writeFileSync(path.join(root, "public/brands/lg.svg"), "x");
    }
    return root;
  };

  it("reads the build's manifest and public files", () => {
    const statics = loadStaticRoutes(build())!;
    expect(statics.list).toEqual(["/", "/brands/lg.svg", "/du-an"]);
    expect(statics.has("/brands")).toBe(false);
  });

  it("is null when the manifest reads but does not even list the home page", () => {
    for (const manifest of ["{}", "[]", '{"version":1}']) expect(loadStaticRoutes(build({ manifest })), manifest).toBeNull();
  });

  it("is null when the manifest or the public folder cannot be read", () => {
    expect(loadStaticRoutes(build({ manifest: null }))).toBeNull();
    expect(loadStaticRoutes(build({ publicDir: false }))).toBeNull();
  });
});
