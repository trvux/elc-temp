// An admin's own Zalo link, from elc-go's /admin/zalo/* routes. The code is
// a secret for ten minutes: keep it in component state only, never in a URL,
// storage, or log line.
export interface ZaloLinkCode {
  code: string;
  /** Time the code has left when Go answered; count down from receipt, not from a clock. */
  expiresInMs: number;
  /** Link that opens the bot; null when Go has no ZALO_BOT_USERNAME. */
  botUrl: string | null;
}

export interface ZaloLinkStatus {
  linked: boolean;
  displayName: string;
}

/** `status` is the HTTP status from Go, or 0 when no answer came. */
export type ZaloResult<T> =
  | { data: T; error: null; status: number }
  | { data: null; error: string; status: number };

/** Same rule as elc-go's domain.CanReceiveAlerts: the page hides, Go decides. */
export function canReceiveZaloAlerts(role: string): boolean {
  return role === "admin" || role === "super_admin";
}
