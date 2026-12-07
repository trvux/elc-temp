import { get as httpGet, type ClientRequest } from "node:http";
import { get as httpsGet } from "node:https";
import { readSnapshot, saveSnapshot } from "./snapshot";
import { parseTable, type RoutingTable } from "./table";

export type RoutingStatus = {
  /** When the running version arrived; null before any table. */
  loadedAt: string | null;
  from: "disk" | "stream" | null;
  /** The last table refused, kept after a good one arrives. */
  rejection: { at: string; error: string } | null;
};

export type RoutingClient = { table(): RoutingTable | null; status(): RoutingStatus; stop(): void };

/**
 * Holds the routing table elc-go streams (`GET /routing-stream`). Reconnects for ever and
 * keeps the last table meanwhile, on disk too when `snapshot` names a file. node:http rather
 * than fetch: Node's fetch cuts a stream that has been quiet for five minutes.
 */
export function startRoutingClient({
  url,
  retryMs = 2000,
  firstTableTimeoutMs = 10_000,
  // Three of elc-go's 10 second heartbeats.
  idleMs = 30_000,
  maxBytes = 8_000_000,
  snapshot,
  onTable,
  warn = (message: string) => console.warn(`[routing] ${message}`),
}: {
  url: string;
  retryMs?: number;
  firstTableTimeoutMs?: number;
  idleMs?: number;
  maxBytes?: number;
  snapshot?: string;
  onTable?: (table: RoutingTable, conflicts: string[]) => void;
  warn?: (message: string) => void;
}): RoutingClient {
  let current: RoutingTable | null = null;
  let failing = false;
  let unsaved = false;
  let rejected: string | null = null;
  const state: RoutingStatus = { loadedAt: null, from: null, rejection: null };
  let stopped = false;
  let disconnect = () => {};

  /** Takes `json` as the table if it is one; otherwise says why not. */
  function accept(json: string, from: "disk" | "stream"): string | null {
    const parsed = parseTable(json);
    if ("error" in parsed) {
      state.rejection = { at: new Date().toISOString(), error: parsed.error };
      return parsed.error;
    }
    const isNew = parsed.table.version !== current?.version;
    current = parsed.table;
    // After a restart the disk copy comes first, then Go sends the same version: say the stream holds it now.
    if (isNew || (from === "stream" && state.from === "disk")) {
      state.loadedAt = new Date().toISOString();
      state.from = from;
    }
    if (isNew) {
      try {
        onTable?.(parsed.table, parsed.conflicts);
      } catch (error) {
        warn(`routing table report failed: ${error}`);
      }
    }
    return null;
  }

  function keep(json: string) {
    if (!snapshot) return;
    saveSnapshot(snapshot, json).then(
      () => (unsaved = false),
      (error: Error) => {
        if (!unsaved) warn(`cannot save the routing table: ${error.message}`);
        unsaved = true;
      },
    );
  }

  function connect() {
    let over = false;
    let request: ClientRequest | undefined;
    let retry: NodeJS.Timeout | undefined;
    let silence: NodeJS.Timeout | undefined;
    const deadline = setTimeout(() => fail("no table in time"), firstTableTimeoutMs).unref();

    function end() {
      clearTimeout(deadline);
      clearTimeout(silence);
      request?.destroy();
    }

    function fail(reason: string) {
      if (over || stopped) return;
      over = true;
      end();
      if (!failing) warn(`routing table stream lost (${reason}); keeping the last table`);
      failing = true;
      retry = setTimeout(connect, retryMs).unref();
    }

    disconnect = () => {
      clearTimeout(retry);
      end();
    };

    function listen() {
      clearTimeout(silence);
      silence = setTimeout(() => fail("silent for too long"), idleMs).unref();
    }

    function read(block: string) {
      const lines = block.split(/\r?\n/);
      if (!lines.includes("event: table")) return;
      const data = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5));
      const json = data.join("\n");
      const error = accept(json, "stream");
      if (error) {
        // Said even while already failing: after elc-go restarts is when a bad table shows up.
        if (error !== rejected) warn(`routing table rejected (${error}); keeping the last table`);
        rejected = error;
        failing = true;
        return fail("rejected table");
      }
      rejected = null;
      keep(json);
      clearTimeout(deadline);
      if (failing) warn(`routing table stream is back, version ${current?.version}`);
      failing = false;
    }

    try {
      // Tell elc-go which table this process holds, so it can say so when a web app falls behind.
      const target = new URL(url);
      if (current) target.searchParams.set("have", current.version);
      request = (url.startsWith("https:") ? httpsGet : httpGet)(target, { agent: false });
    } catch (error) {
      // Not from inside connect(): the caller must have the client before anything is reported.
      queueMicrotask(() => fail((error as Error).message));
      return;
    }
    request.on("error", (error) => fail(error.message));
    request.on("response", (response) => {
      if (response.statusCode !== 200) return fail(`status ${response.statusCode}`);
      let buffer = "";
      response.setEncoding("utf8");
      listen();
      response.on("data", (chunk: string) => {
        if (over) return;
        listen();
        const blocks = (buffer + chunk).split(/\r?\n\r?\n/);
        buffer = blocks.pop() ?? "";
        for (const block of blocks) if (!over) read(block);
        if (buffer.length > maxBytes) fail("event too large");
      });
      response.on("error", (error) => fail(error.message));
      response.on("close", () => fail("connection closed"));
    });
  }

  const onDisk = snapshot ? readSnapshot(snapshot) : null;
  if (onDisk !== null) {
    const error = accept(onDisk, "disk");
    if (error) warn(`ignoring the saved routing table: ${error}`);
  }
  connect();
  return {
    table: () => current,
    status: () => ({ ...state }),
    stop() {
      stopped = true;
      disconnect();
    },
  };
}
