"use server";

import { authHeaders } from "@/shared/lib/go-api";

import type { ZaloLinkCode, ZaloLinkStatus, ZaloResult } from "../domain/zalo";

// A check is one long wait on Zalo: Go waits up to 28 s for a message and its
// own limit for the whole check is 40 s. Wait a little longer than that and let
// Go's answer, not ours, end the call.
const DEFAULT_TIMEOUT_MS = 10_000;
const CHECK_TIMEOUT_MS = 45_000;

// Only fixed text is shown, never Go's message: for 502 that message is
// whatever Zalo said.
function messageFor(status: number): string {
  switch (status) {
    case 401:
      return "Phiên đăng nhập đã hết hạn, hãy đăng nhập lại.";
    case 403:
      return "Tài khoản của bạn không được nhận thông báo Zalo.";
    case 429:
      return "Bạn thao tác quá nhiều lần, hãy đợi vài phút rồi thử lại.";
    case 502:
      return "Zalo đang báo lỗi, hãy thử lại sau ít phút.";
    case 503:
      return "Chưa cấu hình Zalo trên máy chủ, hãy báo người quản trị hệ thống.";
    case 504:
      return "Zalo trả lời quá chậm, hãy thử lại sau.";
    default:
      return "Không thực hiện được, hãy thử lại sau.";
  }
}

async function call<T>(
  method: "GET" | "POST" | "DELETE",
  path: string,
  timeoutMs: number,
  parse: (body: unknown) => T | null,
): Promise<ZaloResult<T>> {
  const base = process.env.GO_API_URL;
  if (!base) {
    return { data: null, error: messageFor(503), status: 503 };
  }
  try {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: await authHeaders(),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      // Status only: the body may carry a code or a name.
      console.warn(`[zalo] ${method} ${path} -> ${res.status}`);
      return { data: null, error: messageFor(res.status), status: res.status };
    }
    const body = res.status === 204 ? null : await res.json();
    const data = parse(body);
    if (data === null) {
      console.warn(`[zalo] ${method} ${path}: unexpected answer`);
      return { data: null, error: "Máy chủ trả về dữ liệu không hợp lệ, hãy thử lại sau.", status: 502 };
    }
    return { data, error: null, status: res.status };
  } catch (error) {
    console.warn(`[zalo] ${method} ${path} failed:`, error instanceof Error ? error.name : "unknown");
    return { data: null, error: "Không kết nối được máy chủ, hãy thử lại sau.", status: 0 };
  }
}

function parseStatus(body: unknown): ZaloLinkStatus | null {
  const b = body as { linked?: unknown; display_name?: unknown } | null;
  if (typeof b?.linked !== "boolean") return null;
  return { linked: b.linked, displayName: typeof b.display_name === "string" ? b.display_name : "" };
}

export async function createZaloLinkCodeAction(): Promise<ZaloResult<ZaloLinkCode>> {
  return call("POST", "/admin/zalo/link", DEFAULT_TIMEOUT_MS, (body) => {
    const b = (body ?? {}) as { code?: unknown; expires_at?: unknown; bot_url?: unknown };
    const expiresInMs = typeof b.expires_at === "string" ? Date.parse(b.expires_at) - Date.now() : NaN;
    if (typeof b.code !== "string" || b.code === "" || !Number.isFinite(expiresInMs)) return null;
    return { code: b.code, expiresInMs, botUrl: typeof b.bot_url === "string" ? b.bot_url : null };
  });
}

export async function checkZaloLinkAction(): Promise<ZaloResult<ZaloLinkStatus>> {
  return call("POST", "/admin/zalo/link/check", CHECK_TIMEOUT_MS, parseStatus);
}

export async function getZaloLinkStatusAction(): Promise<ZaloResult<ZaloLinkStatus>> {
  return call("GET", "/admin/zalo/me", DEFAULT_TIMEOUT_MS, parseStatus);
}

export async function unlinkZaloAction(): Promise<ZaloResult<ZaloLinkStatus>> {
  return call("DELETE", "/admin/zalo/me", DEFAULT_TIMEOUT_MS, () => ({ linked: false, displayName: "" }));
}

// Removes only the waiting code; an existing link stays (Go: DELETE /admin/zalo/link, 204).
export async function cancelZaloLinkCodeAction(): Promise<ZaloResult<ZaloLinkStatus>> {
  return call("DELETE", "/admin/zalo/link", DEFAULT_TIMEOUT_MS, () => ({ linked: false, displayName: "" }));
}
