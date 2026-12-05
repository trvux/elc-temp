import { updateSession } from "@/shared/lib/auth/session";
import type { NextRequest } from "next/server";

// No redirects here: nginx answers 308 (from the `redirects` table) or 410 before a request
// reaches Next. See docs/redirects.md.
export async function proxy(request: NextRequest) {
  return await updateSession(request);
}
