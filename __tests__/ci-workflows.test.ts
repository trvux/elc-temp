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

  it("runs the standalone tests on the build, before it is shipped", () => {
    for (const [name, next] of [["ci.yml", "bunx tsc"], ["deploy.yml", "Prepare standalone files"]]) {
      const yaml = read(name);
      const index = yaml.indexOf("run: bun run test:standalone");
      expect(index, name).toBeGreaterThan(yaml.indexOf("bun run build"));
      expect(index, name).toBeLessThan(yaml.indexOf(next));
    }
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

describe("routing comparison tests in the workflows", () => {
  it("run in ci and before deploy", () => {
    const step = "python3 -m unittest scripts/routing-compare/test_compare.py";
    expect(read("ci.yml")).toContain(step);
    const deploy = read("deploy.yml");
    expect(deploy).toContain(step);
    expect(deploy.indexOf(step)).toBeLessThan(deploy.indexOf("Deploy to VPS via Rsync"));
  });
});

describe("static pages a pull request removes", () => {
  it("are listed by deploy as an artifact, from the build it ships", () => {
    const deploy = read("deploy.yml");
    const list = deploy.indexOf("bun scripts/static-routes.ts list > static-routes.txt");
    expect(list).toBeGreaterThan(deploy.indexOf("bun run build"));
    expect(deploy.slice(list)).toMatch(/uses: actions\/upload-artifact@v\d+\s+with:\s+name: static-routes\s+path: static-routes\.txt/);
  });

  it("are printed by ci against main's last deploy", () => {
    const ci = read("ci.yml");
    expect(ci).toContain("actions: read");
    expect(ci).toMatch(/gh run download .*-n static-routes/);
    const diff = ci.indexOf("bun scripts/static-routes.ts diff");
    expect(diff).toBeGreaterThan(ci.indexOf("bun run build"));
    expect(ci).toContain("$GITHUB_STEP_SUMMARY");
    expect(ci).toContain("if: github.event_name == 'pull_request'");
  });
});

describe("the saved routing table", () => {
  it("lives in the deploy user's home, expanded before pm2 reads it", () => {
    const deploy = read("deploy.yml");
    const ecosystem = readFileSync(path.resolve(__dirname, "../scripts/deploy/write-ecosystem.py"), "utf8");
    expect(ecosystem).toContain('"ROUTING_SNAPSHOT": os.path.join(home, ".elc-routing/table.json")');
    expect(ecosystem).toContain("os.path.expanduser");
    expect(deploy).toContain("mkdir -p ~/.elc-routing && chmod 700 ~/.elc-routing");
  });
});
