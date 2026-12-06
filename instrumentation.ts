// Runs once when the server starts, before it takes requests (not during `next build`).
// Connects the router client now: elc-go calls the web app missing after 60 seconds without a
// listener, and after a reload a quiet night may bring no request for minutes (elc-temp#97).
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { ensureRoutingClient } = await import("@/shared/lib/routing/start");
    ensureRoutingClient();
  } catch (error) {
    // The first request tries again; a failure here must never stop the server from starting.
    console.error("[routing] cannot start at boot:", error);
  }
}
