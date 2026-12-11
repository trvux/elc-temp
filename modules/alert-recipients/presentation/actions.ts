"use server";

import { authHeaders } from "@/shared/lib/go-api";

import type { AlertRecipients, ChannelRecipients, Recipient } from "../domain";

export type RecipientsResult =
  | { data: AlertRecipients; error: null; status: number }
  | { data: null; error: string; status: number };

// Fixed text only: never show Go's message.
function messageFor(status: number): string {
  switch (status) {
    case 401:
      return "Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.";
    case 403:
      return "Tài khoản của bạn không có quyền xem danh sách này.";
    default:
      return "Chưa tải được danh sách, hãy thử lại.";
  }
}

function parseRecipient(v: unknown): Recipient | null {
  const r = v as { name?: unknown; detail?: unknown; reason?: unknown; is_me?: unknown } | null;
  if (!r || typeof r.name !== "string") return null;
  if (r.reason !== "env" && r.reason !== "account" && r.reason !== "linked") return null;
  const out: Recipient = { name: r.name, reason: r.reason };
  if (typeof r.detail === "string" && r.detail) out.detail = r.detail;
  // Go omits is_me when false, so absent falls back to the email/name guess in domain isMe().
  if (r.is_me === true) out.isMe = true;
  return out;
}

function parseChannel(v: unknown): ChannelRecipients | null {
  const c = v as { configured?: unknown; recipients?: unknown } | null;
  if (!c || typeof c.configured !== "boolean") return null;
  const list = c.recipients ?? [];
  if (!Array.isArray(list)) return null;
  const recipients = list.map(parseRecipient);
  if (recipients.some((r) => r === null)) return null;
  return { configured: c.configured, recipients: recipients as Recipient[] };
}

export async function getAlertRecipientsAction(): Promise<RecipientsResult> {
  const base = process.env.GO_API_URL;
  if (!base) return { data: null, error: messageFor(500), status: 500 };
  try {
    const res = await fetch(`${base}/admin/alerts/recipients`, {
      headers: await authHeaders(),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.warn(`[alerts] GET recipients -> ${res.status}`);
      return { data: null, error: messageFor(res.status), status: res.status };
    }
    const body = (await res.json()) as { email?: unknown; zalo?: unknown } | null;
    const email = parseChannel(body?.email);
    const zalo = parseChannel(body?.zalo);
    if (!email || !zalo) {
      console.warn("[alerts] GET recipients: unexpected answer");
      return { data: null, error: messageFor(502), status: 502 };
    }
    return { data: { email, zalo }, error: null, status: 200 };
  } catch (error) {
    console.warn("[alerts] GET recipients failed:", error instanceof Error ? error.name : "unknown");
    return { data: null, error: "Không kết nối được máy chủ, hãy thử lại.", status: 0 };
  }
}
