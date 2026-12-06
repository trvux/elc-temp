import { proxy as sharedProxy } from "@/shared/proxy";
import { captureAttribution } from "@/shared/lib/attribution-capture";
import { prefersMarkdown } from "@/shared/lib/agent-markdown/negotiate";
import { resolveMarkdownRoute } from "@/shared/lib/agent-markdown/routes";
import { ROUTE_HEADER, badEncoding, routeWithNote } from "@/shared/lib/routing/route";
import { NextResponse, type NextRequest } from "next/server";

// Files: the router looks at them (a row must never hide one), nothing after it does.
const FILE = /^\/favicon\.ico|\.(?:svg|png|jpg|jpeg|gif|webp)$/;

function decodes(pathname: string) {
  try {
    // A NUL byte decodes fine, but Go refuses it as a slug and the [slug] page answers 500.
    return !decodeURIComponent(pathname).includes("\0");
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  // Log only unless ROUTING=enforce: nginx still answers the redirects and the 410s.
  const { response: routed, note } = routeWithNote(request);
  if (routed) return routed;
  const response = await afterRouter(request, note);
  // Let through under enforce: whatever Next answers (page, API, 404, login redirect) says what the router decided.
  // The header is only a label: if it cannot be set, the answer goes on without it.
  try {
    if (note && !response.headers.has(ROUTE_HEADER)) response.headers.set(ROUTE_HEADER, note);
  } catch (error) {
    console.error("[routing] cannot set x-elc-route:", error);
  }
  return response;
}

async function afterRouter(request: NextRequest, note: string | null): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const isRead = request.method === "GET" || request.method === "HEAD";

  // A path like /%E0%A4%A cannot be decoded. Next answers it with a 500 (elc-temp#80): it picks 400,
  // then finds no page to render a 400 with in an App Router build. Answer it here, as nginx does.
  if (!decodes(pathname)) {
    return new NextResponse("400 Bad Request: the path is not valid percent-encoded UTF-8", {
      status: 400,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8",
        ...(note ? { [ROUTE_HEADER]: badEncoding(note) } : {}),
      },
    });
  }

  // Internal Markdown handlers (reached via rewrite) skip redirect/session logic.
  if (pathname.startsWith("/agent-md/") || FILE.test(pathname)) return NextResponse.next();

  // `.md` suffix always serves Markdown; otherwise Accept negotiation decides.
  const markdownRoute = isRead ? resolveMarkdownRoute(pathname) : null;
  if (markdownRoute && (markdownRoute.explicit || prefersMarkdown(request.headers.get("accept")))) {
    // Behind nginx/Cloudflare, `X-Forwarded-Proto: https` makes request.url https://, but this
    // Node server only speaks plain http. Next treats a rewrite target whose protocol differs from
    // the server's own as an EXTERNAL URL and proxies it over TLS to itself (EPROTO -> 500).
    // A rewrite is always internal, so pin the protocol the server really listens on.
    const target = request.nextUrl.clone();
    target.pathname = markdownRoute.target;
    target.search = "";
    target.protocol = "http:";
    return NextResponse.rewrite(target);
  }

  const response = await sharedProxy(request);
  // Decorates whatever response the redirect/session logic above already
  // produced (redirect or next) — doesn't change its behavior.
  captureAttribution(request, response);
  // The same URL now has two representations; caches must key on Accept.
  if (markdownRoute) response.headers.append("Vary", "Accept");
  return response;
}

export const config = {
  matcher: [
    // Skipped by folder, never by extension: a path ending like a file may still be a row of `urls`.
    // api/inquiries/files is excluded: a proxied body is buffered and truncated at 10 MB, and customer
    // files go up to 15 MB. The route does its own checks and elc-go enforces the limits.
    "/((?!_next/|images/|logo/|brands/|fonts/|api/inquiries/files).*)",
  ],
};
