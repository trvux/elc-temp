// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { report } from "../scripts/static-routes";

let root: string;
const build = (routes: string[]) =>
  writeFileSync(
    path.join(root, ".next/standalone/.next/app-path-routes-manifest.json"),
    JSON.stringify(Object.fromEntries(routes.map((route) => [`${route}/page`, route]))),
  );

beforeEach(() => {
  root = mkdtempSync(path.join(tmpdir(), "elc-routes-"));
  mkdirSync(path.join(root, ".next/standalone/.next"), { recursive: true });
  mkdirSync(path.join(root, "public"));
  writeFileSync(path.join(root, "public/key.txt"), "x");
  build(["/", "/du-an", "/form", "/san-pham/[slug]"]);
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

describe("scripts/static-routes", () => {
  it("lists the static pages of the build, one a line", () => {
    expect(report(["list"], root)).toBe("/\n/du-an\n/form\n/key.txt\n");
  });

  it("names only the pages the old list had and this build lost", () => {
    const old = path.join(root, "old.txt");
    writeFileSync(old, report(["list"], root));
    expect(report(["diff", old], root)).toBe("");
    build(["/", "/du-an", "/moi"]);
    expect(report(["diff", old], root)).toBe("/form\n");
  });

  it("fails rather than list nothing when there is no build", () => {
    rmSync(path.join(root, ".next"), { recursive: true });
    expect(() => report(["list"], root)).toThrow();
  });
});
