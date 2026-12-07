import { buildGoneMarkdown, MARKDOWN_HEADERS } from "@/shared/lib/agent-markdown/render";

// Not a public URL. The old nginx config rewrote dead (410) paths here for
// Markdown clients; since routing 1.5 the router answers those itself
// (shared/lib/routing/route.ts), so nothing points here any more. Removing
// the route is left to its own change (elc-temp#69).
export function GET() {
  return new Response(buildGoneMarkdown(), { status: 410, headers: MARKDOWN_HEADERS });
}
