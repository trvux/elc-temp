import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

type Rows = [from: string, to: string][];

const listen = (server: Server, port: number) =>
  new Promise<number>((resolve) =>
    server.listen(port, "127.0.0.1", () => resolve((server.address() as AddressInfo).port)),
  );
const close = (server: Server) =>
  new Promise<void>((resolve) => {
    server.closeAllConnections();
    server.close(() => resolve());
  });

/** Stands in for elc-go: streams the routing table, knows nothing else. */
export async function startFakeGo({ hang = false }: { hang?: boolean } = {}) {
  let server: Server;
  let port = 0;
  let table = "";
  const streams = new Set<ServerResponse>();
  const push = (version: string, rows: Rows) => {
    const redirects = rows.map(([from, to]) => ({ from, to }));
    table = `event: table\ndata: ${JSON.stringify({ version, redirects })}\n\n`;
    streams.forEach((res) => res.write(table));
  };
  const up = async () => {
    server = createServer((req, res) => {
      if (req.url !== "/routing-stream") {
        res.writeHead(404, { "content-type": "application/json" }).end('{"error":"not found"}');
        return;
      }
      if (hang) return;
      res.writeHead(200, { "content-type": "text/event-stream" });
      res.flushHeaders();
      if (table) res.write(table);
      streams.add(res);
      res.on("close", () => streams.delete(res));
    });
    port = await listen(server, port);
  };
  await up();
  return { url: `http://127.0.0.1:${port}`, push, up, down: () => close(server) };
}

export type Decision = {
  time: string;
  path: string;
  decision: number;
  target: string;
  version: string;
  instance: string;
  dryRun: boolean;
};

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The standalone build, run as production runs it, from a copy so the build stays untouched. */
export async function startApp(env: Record<string, string>) {
  const build = path.resolve(__dirname, "../../.next/standalone");
  if (!existsSync(path.join(build, "server.js"))) throw new Error("run `bun run build` first");
  const directory = mkdtempSync(path.join(tmpdir(), "elc-standalone-"));
  cpSync(build, directory, { recursive: true, verbatimSymlinks: true });

  const probe = createServer();
  const port = await listen(probe, 0);
  await close(probe);

  const inherited = { ...process.env };
  delete inherited.ROUTING;
  const child = spawn("node", ["server.js"], {
    cwd: directory,
    env: { ...inherited, NODE_ENV: "production", HOSTNAME: "127.0.0.1", PORT: String(port), ...env },
  });
  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  child.stderr.on("data", (chunk) => (output += chunk));

  for (let i = 0; !output.includes("Ready"); i++) {
    if (i > 600 || child.exitCode !== null) throw new Error(`app did not start:\n${output}`);
    await pause(100);
  }

  const decisions = (): Decision[] =>
    output
      .split("\n")
      .filter((line) => line.startsWith("{") && line.includes('"decision"'))
      .map((line) => JSON.parse(line));

  const get = (url: string, headers: Record<string, string> = {}) =>
    fetch(`http://127.0.0.1:${port}${url}`, { redirect: "manual", headers });

  return {
    get,
    decisions,
    running: () => child.exitCode === null,
    /** The decisions one request adds. */
    async logged(url: string): Promise<Decision[]> {
      const before = decisions().length;
      await (await get(url)).arrayBuffer();
      await pause(100);
      return decisions().slice(before);
    },
    /** Requests `url` until a decision from table `version` shows up. */
    async waitForVersion(version: string, url: string) {
      for (let i = 0; i < 100; i++) {
        const [decision] = await this.logged(url);
        if (decision?.version === version) return decision;
        await pause(100);
      }
      throw new Error(`version ${version} never used:\n${output.slice(-3000)}`);
    },
    async stop() {
      if (child.exitCode === null) {
        const exited = new Promise((resolve) => child.once("exit", resolve));
        child.kill("SIGKILL");
        await exited;
      }
      rmSync(directory, { recursive: true, force: true });
    },
  };
}
