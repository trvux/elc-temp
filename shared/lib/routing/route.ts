// Applies the router's decision to one request. Log only unless ROUTING=enforce (step 1.5).
import { MARKDOWN_HEADERS, buildGoneMarkdown } from "@/shared/lib/agent-markdown/render";
import { NextResponse, type NextRequest } from "next/server";
import { startRoutingClient, type RoutingClient } from "./client";
import { decide, shadowed, type Verdict } from "./decide";
import { loadStaticRoutes, type StaticRoutes } from "./static-routes";

// One client and one reading of the build per process, kept on globalThis so they outlive module
// reloads. Next advises against shared state in Proxy; ADR 0001 accepts it and tests/standalone
// holds it on the real build.
const holder = globalThis as { __elcRouting?: RoutingClient; __elcStatics?: { value: StaticRoutes | null } };

const NO_STORE = { "Cache-Control": "no-store" };
const GONE_HTML =
  '<!doctype html><html lang="vi"><meta charset="utf-8"><title>410 Gone</title><h1>410 Gone</h1><p>Trang này không còn nữa. <a href="/">Về trang chủ</a></p></html>';

const some = (keys: string[]) => `${keys.slice(0, 20).join(" ")}${keys.length > 20 ? ` and ${keys.length - 20} more` : ""}`;

function statics(): StaticRoutes | null {
  if (!holder.__elcStatics) {
    holder.__elcStatics = { value: loadStaticRoutes(process.cwd()) };
    if (!holder.__elcStatics.value) console.warn("[routing] cannot read the build: deciding nothing");
  }
  return holder.__elcStatics.value;
}

function client(api: string, build: StaticRoutes): RoutingClient {
  return (holder.__elcRouting ??= startRoutingClient({
    url: `${api.replace(/\/+$/, "")}/routing-stream`,
    snapshot: process.env.ROUTING_SNAPSHOT || undefined,
    onTable(table, conflicts) {
      const hidden = shadowed(table, build);
      if (conflicts.length) console.warn(`[routing] version ${table.version}: keys in more than one list: ${some(conflicts)}`);
      if (hidden.length) console.warn(`[routing] version ${table.version}: rows hidden by a static route: ${some(hidden)}`);
    },
  }));
}

// Next reaches itself under the name it listens on; nginx always sends the site's own Host.
const isOwnCall = (host: string | null) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host ?? "");

// `scripts/routing-compare` tags its requests with ?elc_cmp=<run>-<n> to match a decision to a request.
const MARK = /^[0-9a-f]{8}-\d{1,7}$/;

function log(path: string, verdict: Verdict, version: string, dryRun: boolean, markParam: string | null) {
  if (verdict.decision === "pass" && verdict.reason !== "target-not-found") return;
  const detail =
    verdict.decision === 308
      ? { target: verdict.target }
      : verdict.decision === "pass"
        ? { reason: verdict.reason, wanted: verdict.wanted }
        : {};
  console.log(
    JSON.stringify({
      time: new Date().toISOString(),
      path,
      decision: verdict.decision,
      ...detail,
      ...(markParam !== null && MARK.test(markParam) ? { mark: markParam } : {}),
      version,
      instance: `${process.env.NODE_APP_INSTANCE ?? "0"}:${process.pid}`,
      dryRun,
    }),
  );
}

function respond(request: NextRequest, verdict: Verdict): NextResponse | null {
  if (verdict.decision === 308) {
    return NextResponse.redirect(new URL(verdict.target, request.nextUrl.href), {
      status: 308,
      headers: { "Cache-Control": "public, max-age=300" },
    });
  }
  if (verdict.decision === 410) {
    return verdict.markdown
      ? new NextResponse(buildGoneMarkdown(), { status: 410, headers: MARKDOWN_HEADERS })
      : new NextResponse(GONE_HTML, {
          status: 410,
          headers: { ...NO_STORE, "Content-Type": "text/html; charset=utf-8", Vary: "Accept" },
        });
  }
  if (verdict.decision === 404) {
    return new NextResponse("404 Not Found", {
      status: 404,
      headers: { ...NO_STORE, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return null;
}

/**
 * Null lets the request go on as if there were no router. Only reads memory, so a request never
 * waits for the API, and whatever goes wrong lets it through.
 */
export function routeRequest(request: NextRequest): NextResponse | null {
  try {
    const mode = process.env.ROUTING;
    if (mode === "off") return null;
    const enforce = mode === "enforce";
    const { pathname, search } = request.nextUrl;
    if (pathname.startsWith("/agent-md/")) {
      if (!enforce || isOwnCall(request.headers.get("host"))) return null;
      return new NextResponse("404 Not Found", { status: 404, headers: NO_STORE });
    }
    const api = process.env.GO_API_URL;
    // The Markdown handlers fetch the app's own HTML: not a visitor, would count twice.
    if (!api || request.headers.has("x-elc-internal-md")) return null;
    const build = statics();
    if (!build) return null;
    const table = client(api, build).table();
    if (!table) return null;
    const verdict = decide(table, build, pathname, search, request.headers.get("accept"));
    log(pathname, verdict, table.version, !enforce, request.nextUrl.searchParams.get("elc_cmp"));
    return enforce ? respond(request, verdict) : null;
  } catch (error) {
    console.error("[routing] failed:", error);
    return null;
  }
}
