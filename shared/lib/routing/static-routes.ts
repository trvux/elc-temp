// What the build answers itself: ADR 0003, points 4 and 7. Read from the build, never listed by hand.
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { routeKey } from "./table";

export type StaticRoutes = { has(key: string): boolean; list: readonly string[] };

// `/[slug]` and `/<section>/[slug]` render rows of `urls`: the table decides those.
const CONTENT_ROUTE = /^(\/[^/[]+)?\/\[slug\]$/;

function pattern(route: string): RegExp {
  const source = route
    .split("/")
    .slice(1)
    .map((segment) => {
      if (/^\[\[\.\.\..+\]\]$/.test(segment)) return "(?:/.*)?";
      if (/^\[\.\.\..+\]$/.test(segment)) return "/.+";
      if (/^\[.+\]$/.test(segment)) return "/[^/]+";
      return `/${segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`;
    })
    .join("");
  return new RegExp(`^${source}$`);
}

export function buildStaticRoutes(routes: readonly string[], publicFiles: readonly string[]): StaticRoutes {
  const kept = routes.filter((route) => !CONTENT_ROUTE.test(route));
  const exact = new Set([...kept.filter((route) => !route.includes("[")), ...publicFiles].map(routeKey));
  const patterns = kept.filter((route) => route.includes("[")).map(pattern);
  return {
    has: (key) => key.startsWith("/_next/") || exact.has(key) || patterns.some((p) => p.test(key)),
    list: [...new Set([...kept, ...publicFiles])].sort(),
  };
}

/** `root` is the directory the server runs in. Null when the build cannot be read. */
export function loadStaticRoutes(root: string, publicDir = path.join(root, "public")): StaticRoutes | null {
  try {
    const manifest: Record<string, string> = JSON.parse(
      readFileSync(path.join(root, ".next/app-path-routes-manifest.json"), "utf8"),
    );
    const files = readdirSync(/*turbopackIgnore: true*/ publicDir, { recursive: true, encoding: "utf8" })
      .filter((name) => statSync(path.join(publicDir, name)).isFile())
      .map((name) => `/${name.split(path.sep).join("/")}`);
    const routes = Object.values(manifest);
    // Every build has the home page: without it this is not the manifest we know.
    return routes.includes("/") ? buildStaticRoutes(routes, files) : null;
  } catch {
    return null;
  }
}
