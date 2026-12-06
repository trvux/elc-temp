import { get } from "node:http";
import { parseTable, type RoutingTable } from "./table";

export type RoutingClient = { table(): RoutingTable | null; stop(): void };

/**
 * Holds the routing table elc-go streams (`GET /routing-stream`). Reconnects for ever and
 * keeps the last table meanwhile. node:http rather than fetch: Node's fetch cuts a stream
 * that has been quiet for five minutes.
 */
export function startRoutingClient({
  url,
  retryMs = 2000,
  firstTableTimeoutMs = 10_000,
  warn = (message: string) => console.warn(`[routing] ${message}`),
}: {
  url: string;
  retryMs?: number;
  firstTableTimeoutMs?: number;
  warn?: (message: string) => void;
}): RoutingClient {
  let current: RoutingTable | null = null;
  let failing = false;
  let stopped = false;
  let disconnect = () => {};

  function connect() {
    let over = false;
    const request = get(url, { agent: false });
    const deadline = setTimeout(() => fail("no table in time"), firstTableTimeoutMs).unref();
    let retry: NodeJS.Timeout | undefined;

    function fail(reason: string) {
      if (over || stopped) return;
      over = true;
      clearTimeout(deadline);
      request.destroy();
      if (!failing) warn(`routing table stream lost (${reason}); keeping the last table`);
      failing = true;
      retry = setTimeout(connect, retryMs).unref();
    }

    disconnect = () => {
      clearTimeout(deadline);
      clearTimeout(retry);
      request.destroy();
    };

    function read(block: string) {
      const lines = block.split(/\r?\n/);
      if (!lines.includes("event: table")) return;
      const data = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5));
      const parsed = parseTable(data.join("\n"));
      if ("error" in parsed) return fail(`rejected table: ${parsed.error}`);
      const { table } = parsed;
      current = table;
      clearTimeout(deadline);
      if (failing) warn(`routing table stream is back, version ${table.version}`);
      failing = false;
    }

    request.on("error", (error) => fail(error.message));
    request.on("response", (response) => {
      if (response.statusCode !== 200) return fail(`status ${response.statusCode}`);
      let buffer = "";
      response.setEncoding("utf8");
      response.on("data", (chunk: string) => {
        const blocks = (buffer + chunk).split(/\r?\n\r?\n/);
        buffer = blocks.pop() ?? "";
        for (const block of blocks) if (!over) read(block);
      });
      response.on("error", (error) => fail(error.message));
      response.on("close", () => fail("connection closed"));
    });
  }

  connect();
  return {
    table: () => current,
    stop() {
      stopped = true;
      disconnect();
    },
  };
}
