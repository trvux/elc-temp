// Runs once when the server starts, before it takes requests (not during `next build`: Next skips
// register() while NEXT_PHASE is phase-production-build). Connects the router client now: elc-go
// calls the web app missing after 60 seconds without a listener, and after a reload a quiet night
// may bring no request for minutes (elc-temp#97).
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { ensureRoutingClient } = await import("@/shared/lib/routing/start");
      ensureRoutingClient();
    } catch (error) {
      // Starting threw, so nothing is held and the first request tries again. A build that cannot be
      // read is not tried again (statics() remembers it). Either way the server must still start.
      console.error("[routing] cannot start at boot:", error);
    }
  }
}
