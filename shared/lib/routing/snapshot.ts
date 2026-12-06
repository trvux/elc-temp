// The last routing table on disk, for a restart while elc-go is away (ADR 0003, "Kèm theo").
import { readFileSync } from "node:fs";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

export function readSnapshot(file: string): string | null {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Written beside the file, then renamed: a reader or another process never sees half of it. */
export function saveSnapshot(file: string, json: string): Promise<void> {
  const temp = `${file}.${process.pid}.tmp`;
  const saved = queue.then(async () => {
    try {
      await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
      await writeFile(temp, json, { mode: 0o600 });
      await rename(temp, file);
    } catch (error) {
      await rm(temp, { force: true }).catch(() => {});
      throw error;
    }
  });
  queue = saved.catch(() => {});
  return saved;
}
