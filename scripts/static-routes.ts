// The static pages of a build, for the deploy gate and CI to say which ones a pull request removes (ADR 0003, point 5).
// Whether a removed page is covered by the routing table: scripts/deploy-gate.ts.
//   bun scripts/static-routes.ts list
//   bun scripts/static-routes.ts diff <list of the deployed build>
import { readFileSync } from "node:fs";
import path from "node:path";
import { loadStaticRoutes } from "../shared/lib/routing/static-routes";

export function report(argv: readonly string[], root: string): string {
  const statics = loadStaticRoutes(path.join(root, ".next/standalone"), path.join(root, "public"));
  if (!statics) throw new Error("cannot read the build: run `bun run build` first");
  const [command, file] = argv;
  if (command === "list") return statics.list.map((page) => `${page}\n`).join("");
  if (command !== "diff" || !file) throw new Error("usage: list | diff <file>");
  const now = new Set(statics.list);
  return readFileSync(file, "utf8")
    .split("\n")
    .filter((page) => page && !now.has(page))
    .map((page) => `${page}\n`)
    .join("");
}

if (process.argv[1]?.endsWith("static-routes.ts")) {
  process.stdout.write(report(process.argv.slice(2), path.resolve(__dirname, "..")));
}
