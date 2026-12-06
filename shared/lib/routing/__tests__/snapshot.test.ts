// @vitest-environment node
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readSnapshot, saveSnapshot } from "../snapshot";

let dir: string;
beforeEach(() => (dir = mkdtempSync(path.join(tmpdir(), "elc-snap-"))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("routing snapshot", () => {
  it("is null when there is no file", () => {
    expect(readSnapshot(path.join(dir, "table.json"))).toBeNull();
  });

  it("creates the folder and reads back what was saved", async () => {
    const file = path.join(dir, "a/b/table.json");
    await saveSnapshot(file, "one");
    expect(readSnapshot(file)).toBe("one");
  });

  it("is always one whole version under parallel saves, and leaves no temp file", async () => {
    const file = path.join(dir, "table.json");
    const versions = Array.from({ length: 100 }, (_, i) => `${i}:`.padEnd(20_000, "x"));
    await saveSnapshot(file, versions[0]);
    const saves = versions.map((version) => saveSnapshot(file, version));
    for (let i = 0; i < 200; i++) {
      expect(versions).toContain(readSnapshot(file));
      await new Promise((resolve) => setImmediate(resolve));
    }
    await Promise.all(saves);
    expect(readSnapshot(file)).toBe(versions[99]);
    expect(readdirSync(dir)).toEqual(["table.json"]);
  });

  it("rejects when the folder cannot be made, and still saves the next one", async () => {
    writeFileSync(path.join(dir, "blocked"), "");
    await expect(saveSnapshot(path.join(dir, "blocked/table.json"), "x")).rejects.toThrow();
    await saveSnapshot(path.join(dir, "table.json"), "y");
    expect(readSnapshot(path.join(dir, "table.json"))).toBe("y");
  });
});
