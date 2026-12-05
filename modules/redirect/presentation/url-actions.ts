"use server";

import { authHeaders } from "@/shared/lib/go-api";
import type { LedgerPage, NoindexReason, UrlDecision, UrlStatus } from "../domain/types";

const GO_API_URL = process.env.GO_API_URL;

interface GoUrl {
  path: string;
  status: UrlStatus;
  keep_gone: boolean;
  target: string;
  entity_table: string;
  note: string;
  changed_at: string;
  noindex_reason?: NoindexReason;
}

async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { message?: string; fields?: Record<string, string[]> };
    return Object.values(body.fields ?? {}).flat().join(". ") || body.message || fallback;
  } catch {
    return fallback;
  }
}

export async function getUrlsAction(query: {
  q?: string;
  status?: UrlStatus;
  noindex?: boolean;
  page?: number;
}): Promise<{ data: LedgerPage; error: string | null }> {
  const empty: LedgerPage = { items: [], total: 0, counts: {}, noindex: 0 };
  const fallback = "Không tải được danh sách đường dẫn";
  if (!GO_API_URL) return { data: empty, error: "GO_API_URL is not configured" };
  try {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.status) params.set("status", query.status);
    if (query.noindex) params.set("noindex", "true");
    if (query.page) params.set("page", String(query.page));
    const res = await fetch(`${GO_API_URL}/admin/urls?${params}`, {
      headers: await authHeaders(),
      cache: "no-store",
    });
    if (!res.ok) return { data: empty, error: await errorMessage(res, fallback) };
    const body = (await res.json()) as { items: GoUrl[]; total: number; counts: LedgerPage["counts"]; noindex: number };
    const items = body.items.map((u) => ({
      path: u.path,
      status: u.status,
      keepGone: u.keep_gone,
      target: u.target,
      entityTable: u.entity_table,
      note: u.note,
      changedAt: u.changed_at,
      noindexReason: u.noindex_reason,
    }));
    return { data: { items, total: body.total, counts: body.counts, noindex: body.noindex }, error: null };
  } catch (error) {
    console.error("getUrlsAction error:", error);
    return { data: empty, error: fallback };
  }
}

export async function decideUrlAction(input: { path: string; decision: UrlDecision; note: string }) {
  const fallback = "Không lưu được quyết định";
  if (!GO_API_URL) return { error: "GO_API_URL is not configured" };
  try {
    const res = await fetch(`${GO_API_URL}/admin/urls/decision`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify(input),
    });
    return { error: res.ok ? null : await errorMessage(res, fallback) };
  } catch (error) {
    console.error("decideUrlAction error:", error);
    return { error: fallback };
  }
}
