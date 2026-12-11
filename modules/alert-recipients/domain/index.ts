// Who is sent system alerts, from elc-go GET /admin/alerts/recipients (docs/alerts.md).
// Names for Zalo are already masked by Go: show them as they come, never rebuild them.
export type RecipientReason = "env" | "account" | "linked";

export interface Recipient {
  name: string;
  /** Last 4 characters of the Zalo chat id, as Go masked it. */
  detail?: string;
  reason: RecipientReason;
  /** Go says this row is the caller's own (elc-go docs/alerts.md). Absent on older servers. */
  isMe?: boolean;
}

export interface ChannelRecipients {
  configured: boolean;
  recipients: Recipient[];
}

export interface AlertRecipients {
  email: ChannelRecipients;
  zalo: ChannelRecipients;
}

export type ChannelState = "not-configured" | "empty" | "ok";

export function channelState(c: ChannelRecipients): ChannelState {
  if (!c.configured) return "not-configured";
  return c.recipients.length === 0 ? "empty" : "ok";
}

export const REASON_LABEL: Record<RecipientReason, string> = {
  account: "Vai trò admin",
  env: "Cấu hình máy chủ",
  linked: "Tự gắn Zalo",
};

/**
 * Is this row the signed-in person? Email rows carry the address whole (also the ones from the
 * server's .env), so compare it with the account's email. Zalo rows carry the linked account's
 * name; a masked name (env) is never matched.
 */
export function isMe(r: Recipient, me: { name: string; email: string }, channel: "email" | "zalo"): boolean {
  if (r.isMe !== undefined) return r.isMe; // Go knows best; the guess below is for older servers
  const n = r.name.trim().toLowerCase();
  if (n === "") return false;
  if (channel === "email") return n === me.email.trim().toLowerCase();
  return r.reason === "linked" && n === me.name.trim().toLowerCase();
}
