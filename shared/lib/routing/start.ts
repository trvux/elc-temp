// The one router client and the one reading of the build per process. Started when the server
// starts (instrumentation.ts) so elc-go sees a listener at once, and by the first request if
// that did not happen. Both go through here: the state sits on globalThis, which outlives
// module copies (Next advises against shared state in Proxy; ADR 0001 accepts it and
// tests/standalone holds it on the real build).
import { startRoutingClient, type RoutingClient } from "./client";
import { shadowed } from "./decide";
import { loadStaticRoutes, type StaticRoutes } from "./static-routes";

const holder = globalThis as { __elcRouting?: RoutingClient; __elcStatics?: { value: StaticRoutes | null } };

const some = (keys: string[]) => `${keys.slice(0, 20).join(" ")}${keys.length > 20 ? ` and ${keys.length - 20} more` : ""}`;

export function statics(): StaticRoutes | null {
  if (!holder.__elcStatics) {
    holder.__elcStatics = { value: loadStaticRoutes(process.cwd()) };
    if (!holder.__elcStatics.value) console.warn("[routing] cannot read the build: deciding nothing");
  }
  return holder.__elcStatics.value;
}

/** The client, started if it is not yet. Null when there is nothing to connect to: ROUTING=off, no API, no build. */
export function ensureRoutingClient(): RoutingClient | null {
  if (holder.__elcRouting) return holder.__elcRouting;
  const api = process.env.GO_API_URL;
  if (process.env.ROUTING === "off" || !api) return null;
  const build = statics();
  if (!build) return null;
  return (holder.__elcRouting = startRoutingClient({
    url: `${api.replace(/\/+$/, "")}/routing-stream`,
    snapshot: process.env.ROUTING_SNAPSHOT || undefined,
    onTable(table, conflicts) {
      const hidden = shadowed(table, build);
      if (conflicts.length) console.warn(`[routing] version ${table.version}: keys in more than one list: ${some(conflicts)}`);
      if (hidden.length) console.warn(`[routing] version ${table.version}: rows hidden by a static route: ${some(hidden)}`);
    },
  }));
}
