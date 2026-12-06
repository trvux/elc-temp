// Deploy gate (routing 1.5): a static page this build removes must already have a place in the routing table.
//   bun scripts/deploy-gate.ts --removed <pages> [--stream <routing-stream output>] [--report]
// <pages> is the output of `static-routes.ts diff`. The table is the first `table` event of elc-go's
// `/routing-stream`, read over the deploy SSH session (scripts/deploy/gate.sh).
// Exit 0: nothing is lost. 1: a removed page has no redirect, gone row or live content.
// 2: the table could not be read. `--report` never blocks: exit 0 whatever it finds.
import { readFileSync } from "node:fs";
import { parseTable, routeKey, type RoutingTable } from "../shared/lib/routing/table";

export type Verdict = { covered: string[]; missing: string[]; dynamic: string[]; assets: string[] };

// A file of public/ is not a page: removing an image must not stop a deploy (it is only said).
const ASSET = /\.(?:jpe?g|png|gif|webp|avif|svg|ico|bmp|pdf|woff2?|ttf|otf|eot|mp4|webm|mp3|css|js|map|zip)$/i;
export const isAsset = (page: string) => ASSET.test(page);

/**
 * `dynamic` are removed routes with a `[param]`: no table row can stand for them, so they are
 * named but do not stop the deploy.
 */
export function judge(removed: readonly string[], table: RoutingTable): Verdict {
  const verdict: Verdict = { covered: [], missing: [], dynamic: [], assets: [] };
  for (const page of removed) {
    const key = routeKey(page);
    if (isAsset(page)) verdict.assets.push(page);
    else if (page.includes("[")) verdict.dynamic.push(page);
    else if (table.redirects.has(key) || table.gone.has(key) || table.live.has(key)) verdict.covered.push(page);
    else verdict.missing.push(page);
  }
  return verdict;
}

/** The first complete `table` event of a server-sent-events stream. */
export function tableFromStream(text: string): { table: RoutingTable } | { error: string } {
  for (const block of text.split(/\r?\n\r?\n/)) {
    const lines = block.split(/\r?\n/);
    if (!lines.includes("event: table")) continue;
    const json = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5)).join("\n");
    const parsed = parseTable(json);
    return "error" in parsed ? { error: parsed.error } : { table: parsed.table };
  }
  return { error: text.trim() ? "no table event in the stream" : "the stream is empty" };
}

const USAGE = "usage: deploy-gate.ts --removed <file> [--stream <file>] [--report]";

export function run(argv: readonly string[], read: (file: string) => string): { code: number; out: string } {
  let removedFile: string | undefined;
  let streamFile: string | undefined;
  let report = false;
  let onlyPages = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--report") report = true;
    else if (argv[i] === "--pages") onlyPages = true;
    else if (argv[i] === "--removed") removedFile = argv[++i];
    else if (argv[i] === "--stream") streamFile = argv[++i];
    else return { code: 2, out: `${USAGE}\n` };
  }
  if (!removedFile) return { code: 2, out: `${USAGE}\n` };

  const removed = read(removedFile).split("\n").filter(Boolean);
  if (onlyPages) return { code: 0, out: removed.filter((page) => !isAsset(page)).map((page) => `${page}\n`).join("") };
  if (removed.length === 0) return { code: 0, out: "No static page removed.\n" };
  const assetLines = removed.filter(isAsset).map((page) => `  asset removed  ${page}  (a file of public/, does not block)\n`);
  if (assetLines.length === removed.length) return { code: 0, out: assetLines.join("") };

  let table: RoutingTable | null = null;
  let why = "no routing table given";
  if (streamFile) {
    try {
      const result = tableFromStream(read(streamFile));
      if ("table" in result) table = result.table;
      else why = result.error;
    } catch (error) {
      why = error instanceof Error ? error.message : String(error);
    }
  }

  if (!table) {
    if (report) {
      const list = removed.filter((page) => !isAsset(page)).map((page) => `  ${page}  (not checked: ${why})\n`).join("");
      return { code: 0, out: `${assetLines.join("")}Static pages removed, redirects not checked:\n${list}` };
    }
    return { code: 2, out: `Cannot read the routing table (${why}). Deploy stopped.\n` };
  }

  const verdict = judge(removed, table);
  const out = [
    `Static pages removed: ${removed.length}. Routing table version ${table.version}.\n`,
    ...assetLines,
    ...verdict.covered.map((page) => `  ok       ${page}  (redirect, gone or live in the table)\n`),
    ...verdict.dynamic.map((page) => `  dynamic  ${page}  (a route with a parameter: not checked)\n`),
    ...verdict.missing.map((page) => `  MISSING  ${page}\n`),
  ];
  if (verdict.missing.length > 0) {
    out.push(
      "Add a redirect (or a gone row) for each MISSING path in the admin, then deploy again.\n",
      report ? "Report only: this does not block.\n" : "Deploy stopped before rsync.\n",
    );
  }
  return { code: report || verdict.missing.length === 0 ? 0 : 1, out: out.join("") };
}

if (process.argv[1]?.endsWith("deploy-gate.ts")) {
  const done = run(process.argv.slice(2), (file) => readFileSync(file, "utf8"));
  process.stdout.write(done.out);
  process.exitCode = done.code;
}
