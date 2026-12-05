import type { NextRequest } from "next/server";
import { startRoutingClient, type RoutingClient } from "./client";
import { matchRedirect } from "./table";

// One client per process, kept on globalThis so it outlives module reloads. Next advises against
// shared state in Proxy; ADR 0001 accepts it and tests/standalone holds it on the real build.
const holder = globalThis as { __elcRouting?: RoutingClient };

/**
 * Log-only routing (step 0.2): writes what the router would redirect and changes nothing.
 * Only reads memory, so a request never waits for the API; without a table it does nothing.
 */
export function observeRoute(request: NextRequest): void {
  try {
    const api = process.env.GO_API_URL;
    if (process.env.ROUTING === "off" || !api) return;
    // The Markdown handlers fetch the app's own HTML: not a visitor, would count twice.
    if (request.headers.has("x-elc-internal-md")) return;
    const client = (holder.__elcRouting ??= startRoutingClient({
      url: `${api.replace(/\/+$/, "")}/routing-stream`,
    }));
    const table = client.table();
    if (!table) return;
    const { pathname, search } = request.nextUrl;
    const target = matchRedirect(table, pathname, search);
    if (target === null) return;
    console.log(
      JSON.stringify({
        time: new Date().toISOString(),
        path: pathname,
        decision: 308,
        target,
        version: table.version,
        instance: `${process.env.NODE_APP_INSTANCE ?? "0"}:${process.pid}`,
        dryRun: true,
      }),
    );
  } catch (error) {
    console.error("[routing] observe failed:", error);
  }
}
