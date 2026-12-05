// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const read = (name: string) =>
  readFileSync(path.resolve(__dirname, "../.github/workflows", name), "utf8");

const TEST_STEP = "- run: bun run test\n";
const INSTALL = "bun install --frozen-lockfile";

// The text of one step: from its "- " line to the next step.
const stepAt = (yaml: string, index: number) => yaml.slice(index).split(/\n\s*\n|\n {6}- /)[0];

describe("TypeScript tests in the workflows", () => {
  it("ci runs the TypeScript tests", () => {
    const ci = read("ci.yml");
    expect(ci).toContain(TEST_STEP);
    expect(ci.indexOf(TEST_STEP)).toBeGreaterThan(ci.indexOf(INSTALL));
  });

  it("deploy tests before touching the server", () => {
    const deploy = read("deploy.yml");
    expect(deploy).toContain(TEST_STEP);
    expect(deploy.indexOf(TEST_STEP)).toBeGreaterThan(deploy.indexOf(INSTALL));
    expect(deploy.indexOf(TEST_STEP)).toBeLessThan(deploy.indexOf("Deploy to VPS via Rsync"));
  });

  it("test steps cannot fail silently", () => {
    for (const name of ["ci.yml", "deploy.yml"]) {
      const yaml = read(name);
      const index = yaml.indexOf(TEST_STEP);
      expect(index).toBeGreaterThan(-1);
      expect(stepAt(yaml, index + 2)).not.toContain("continue-on-error");
    }
  });
});
