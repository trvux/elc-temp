// Applies the router's decision to one request. Log only unless ROUTING=enforce (step 1.5).
import { MARKDOWN_HEADERS, buildGoneMarkdown } from "@/shared/lib/agent-markdown/render";
import { NextResponse, type NextRequest } from "next/server";
import { decide, type Verdict } from "./decide";
import { routeKey, type RoutingTable } from "./table";
import { hasRow } from "./explain";
import { ensureRoutingClient, statics } from "./start";
import { routingStats } from "./stats";

export const ROUTE_HEADER = "x-elc-route";
const NO_STORE = { "Cache-Control": "no-store" };
const GONE_HTML =
  '<!doctype html><html lang="vi"><meta charset="utf-8"><title>410 Gone</title><h1>410 Gone</h1><p>Trang này không còn nữa. <a href="/">Về trang chủ</a></p></html>';

// Next reaches itself under the name it listens on; nginx always sends the site's own Host.
const isOwnCall = (host: string | null) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host ?? "");

// `scripts/routing-compare` tags its requests with ?elc_cmp=<run>-<n> to match a decision to a request.
const MARK = /^[0-9a-f]{8}-\d{1,7}$/;

// Which rule of 03-thiet-ke.md "Quyết định cho một request" made the decision.
const ruleOf = (verdict: Verdict): string =>
  verdict.decision === 308 ? "redirect" : verdict.decision === 410 ? "gone" : verdict.decision === 404 ? "probe" : verdict.reason;

// The version is 12 hex characters from elc-go; whatever else arrives is cut down to a header-safe token.
const versionToken = (version: string) => version.replace(/[^A-Za-z0-9._-]/g, "").slice(0, 12) || "-";

/** `x-elc-route`: `<decision>;<rule>;v=<table version>`. One line of ASCII, never the path or the query. */
const noteOf = (verdict: Verdict, version: string) => `${verdict.decision};${ruleOf(verdict)};v=${versionToken(version)}`;

/** The note of a request the router let through, for a path Proxy then answers 400: the table version stays. */
export const badEncoding = (note: string) => `400;bad-encoding;${note.slice(note.lastIndexOf(";") + 1)}`;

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
      rule: ruleOf(verdict),
      ...detail,
      ...(markParam !== null && MARK.test(markParam) ? { mark: markParam } : {}),
      version,
      instance: `${process.env.NODE_APP_INSTANCE ?? "0"}:${process.pid}`,
      dryRun,
    }),
  );
}

function respond(request: NextRequest, verdict: Verdict, note: string): NextResponse | null {
  const explained = { [ROUTE_HEADER]: note };
  if (verdict.decision === 308) {
    return NextResponse.redirect(new URL(verdict.target, request.nextUrl.href), {
      status: 308,
      headers: { ...explained, "Cache-Control": "public, max-age=300" },
    });
  }
  if (verdict.decision === 410) {
    return verdict.markdown
      ? new NextResponse(buildGoneMarkdown(), { status: 410, headers: { ...MARKDOWN_HEADERS, ...explained } })
      : new NextResponse(GONE_HTML, {
          status: 410,
          headers: { ...explained, ...NO_STORE, "Content-Type": "text/html; charset=utf-8", Vary: "Accept" },
        });
  }
  if (verdict.decision === 404) {
    return new NextResponse("404 Not Found", {
      status: 404,
      headers: { ...explained, ...NO_STORE, "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return null;
}

// Counted in both modes: in log only they say what enforce would answer. Never stops a request.
function count(pathname: string, verdict: Verdict, table: RoutingTable) {
  try {
    const hidden = verdict.decision === "pass" && verdict.reason === "static" && hasRow(table, pathname);
    routingStats().record(routeKey(pathname), verdict, hidden);
  } catch (error) {
    console.error("[routing] cannot count:", error);
  }
}

export type Routed = {
  /** The router's own answer; null lets the request go on as if there were no router. */
  response: NextResponse | null;
  /** Value of `x-elc-route` for the response that goes on, to be set by the caller. Only with ROUTING=enforce. */
  note: string | null;
};
const NOTHING: Routed = { response: null, note: null };

/**
 * Null lets the request go on as if there were no router. Only reads memory, so a request never
 * waits for the API, and whatever goes wrong lets it through.
 */
export function routeRequest(request: NextRequest): NextResponse | null {
  return routeWithNote(request).response;
}

/** As `routeRequest`, and the `x-elc-route` value for a request let through (enforce only: log only changes no answer). */
export function routeWithNote(request: NextRequest): Routed {
  try {
    const mode = process.env.ROUTING;
    if (mode === "off") return NOTHING;
    const enforce = mode === "enforce";
    const { pathname, search } = request.nextUrl;
    if (pathname.startsWith("/agent-md/")) {
      if (!enforce || isOwnCall(request.headers.get("host"))) return NOTHING;
      return {
        response: new NextResponse("404 Not Found", { status: 404, headers: { ...NO_STORE, [ROUTE_HEADER]: "404;hidden;v=-" } }),
        note: null,
      };
    }
    const api = process.env.GO_API_URL;
    // The Markdown handlers fetch the app's own HTML: not a visitor, would count twice.
    if (!api || request.headers.has("x-elc-internal-md")) return NOTHING;
    const build = statics();
    if (!build) return NOTHING;
    const table = ensureRoutingClient()?.table();
    if (!table) return NOTHING;
    const verdict = decide(table, build, pathname, search, request.headers.get("accept"));
    log(pathname, verdict, table.version, !enforce, request.nextUrl.searchParams.get("elc_cmp"));
    count(pathname, verdict, table);
    if (!enforce) return NOTHING;
    const note = noteOf(verdict, table.version);
    const response = respond(request, verdict, note);
    return { response, note: response ? null : note };
  } catch (error) {
    console.error("[routing] failed:", error);
    return NOTHING;
  }
}
