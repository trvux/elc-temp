// Who is sent system alerts, from elc-go GET /admin/alerts/recipients (docs/alerts.md).
// Names for Zalo are already masked by Go: show them as they come, never rebuild them.
export type RecipientReason = "env" | "account" | "linked";

export interface Recipient {
  name: string;
  /** Last 4 characters of the Zalo chat id, as Go masked it. */
  detail?: string;
  reason: RecipientReason;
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

/** Is this row the signed-in person? Go sends a name (account name or email), so compare to both. */
export function isMe(r: Recipient, me: { name: string; email: string }): boolean {
  if (r.reason === "env") return false; // env names are masked
  const n = r.name.trim().toLowerCase();
  return n !== "" && (n === me.email.trim().toLowerCase() || n === me.name.trim().toLowerCase());
}
