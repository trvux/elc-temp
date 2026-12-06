import { spawn } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer, request, type IncomingHttpHeaders, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

export type Rows = { redirects?: [from: string, to: string][]; live?: string[]; gone?: string[] };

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
  let connections = 0;
  const streams = new Set<ServerResponse>();
  const push = (version: string, { redirects = [], live = [], gone = [] }: Rows) => {
    const rows = redirects.map(([from, to]) => ({ from, to }));
    table = `event: table\ndata: ${JSON.stringify({ version, redirects: rows, live, gone })}\n\n`;
    streams.forEach((res) => res.write(table));
  };
  const up = async () => {
    server = createServer((req, res) => {
      // The web app now asks for /routing-stream?have=<version>: match the path, not the whole URL.
      if (new URL(req.url ?? "/", "http://harness").pathname !== "/routing-stream") {
        res.writeHead(404, { "content-type": "application/json" }).end('{"error":"not found"}');
        return;
      }
      connections++;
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
  return { url: `http://127.0.0.1:${port}`, push, up, down: () => close(server), connections: () => connections };
}

export type Decision = {
  time: string;
  path: string;
  decision: number | "pass";
  rule?: string;
  target?: string;
  version: string;
  instance: string;
  dryRun: boolean;
};

export const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The standalone build, run as production runs it, from a copy so the build stays untouched. */
export async function startApp(env: Record<string, string>) {
  const root = path.resolve(__dirname, "../..");
  const build = path.join(root, ".next/standalone");
  if (!existsSync(path.join(build, "server.js"))) throw new Error("run `bun run build` first");
  const directory = mkdtempSync(path.join(tmpdir(), "elc-standalone-"));
  // As deploy.yml puts it together before rsync.
  cpSync(build, directory, { recursive: true, verbatimSymlinks: true });
  cpSync(path.join(root, "public"), path.join(directory, "public"), { recursive: true, preserveTimestamps: true });
  cpSync(path.join(root, ".next/static"), path.join(directory, ".next/static"), { recursive: true });

  const probe = createServer();
  const port = await listen(probe, 0);
  await close(probe);

  const inherited = { ...process.env };
  delete inherited.ROUTING;
  delete inherited.ROUTING_SNAPSHOT;
  const child = spawn("node", ["server.js"], {
    cwd: directory,
    env: { ...inherited, NODE_ENV: "production", HOSTNAME: "127.0.0.1", PORT: String(port), ...env },
  });
  let output = "";
  child.stdout.on("data", (chunk) => (output += chunk));
  child.stderr.on("data", (chunk) => (output += chunk));

  async function stop() {
    if (child.exitCode === null) {
      const exited = new Promise((resolve) => child.once("exit", resolve));
      child.kill("SIGKILL");
      await exited;
    }
    rmSync(directory, { recursive: true, force: true });
  }

  for (let i = 0; !output.includes("Ready"); i++) {
    if (i > 600 || child.exitCode !== null) {
      await stop();
      throw new Error(`app did not start:\n${output}`);
    }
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
    /** For headers `fetch` refuses to set, Host above all. */
    raw: (url: string, headers: Record<string, string> = {}) =>
      new Promise<{ status: number; headers: IncomingHttpHeaders; body: string }>((resolve, reject) => {
        request({ host: "127.0.0.1", port, path: url, headers, agent: false }, (response) => {
          let body = "";
          response.setEncoding("utf8");
          response.on("data", (chunk) => (body += chunk));
          response.on("end", () => resolve({ status: response.statusCode!, headers: response.headers, body }));
        })
          .on("error", reject)
          .end();
      }),
    stop,
  };
}
