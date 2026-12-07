"use server";

import { revalidatePath } from "next/cache";
import { authHeaders } from "@/shared/lib/go-api";
import type {
  CreateRedirectInput,
  Redirect,
  RedirectList,
  RedirectQuery,
  RedirectSource,
  UpdateRedirectInput,
} from "../domain/types";
import type {
  RedirectChange,
  RedirectDraft,
  RedirectRelease,
  RedirectState,
  RedirectVersion,
  RestoreResult,
} from "../domain/release";

const GO_API_URL = process.env.GO_API_URL;

interface GoRedirect {
  id: string;
  from_path: string;
  to_path: string;
  is_active: boolean;
  source: RedirectSource;
  note: string;
  created_at: string;
  updated_at: string;
}

function mapRedirect(r: GoRedirect): Redirect {
  return {
    id: r.id,
    fromPath: r.from_path,
    toPath: r.to_path,
    isActive: r.is_active,
    source: r.source,
    note: r.note,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

// Go answers validation failures with { message, fields: { to_path: ["..."] } };
// show the field messages (already written for the admin) when there are any.
async function errorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as {
      message?: string;
      fields?: Record<string, string[]>;
    };
    const detail = Object.values(body.fields ?? {})
      .flat()
      .join(". ");
    return detail || body.message || fallback;
  } catch {
    return fallback;
  }
}

export async function getRedirectsAction(
  query: RedirectQuery = {},
): Promise<{ data: RedirectList; error: string | null }> {
  const empty: RedirectList = { items: [], total: 0 };
  if (!GO_API_URL) return { data: empty, error: "GO_API_URL is not configured" };
  try {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.source) params.set("source", query.source);
    if (query.limit) params.set("limit", String(query.limit));
    if (query.offset) params.set("offset", String(query.offset));
    const res = await fetch(`${GO_API_URL}/admin/redirects?${params}`, {
      headers: await authHeaders(),
      cache: "no-store",
    });
    if (!res.ok)
      return {
        data: empty,
        error: await errorMessage(res, "Không tải được danh sách chuyển hướng"),
      };
    const body = (await res.json()) as { items: GoRedirect[]; total: number };
    return {
      data: { items: body.items.map(mapRedirect), total: body.total },
      error: null,
    };
  } catch (error) {
    console.error("getRedirectsAction error:", error);
    return {
      data: empty,
      error: error instanceof Error ? error.message : "Không tải được danh sách chuyển hướng",
    };
  }
}

export async function createRedirectAction(input: CreateRedirectInput) {
  if (!GO_API_URL) return { data: null, error: "GO_API_URL is not configured" };
  try {
    const res = await fetch(`${GO_API_URL}/admin/redirects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify({
        from_path: input.fromPath,
        to_path: input.toPath,
        note: input.note ?? "",
      }),
    });
    if (!res.ok)
      return {
        data: null,
        error: await errorMessage(res, "Không tạo được chuyển hướng"),
      };
    return { data: mapDraft((await res.json()) as GoDraft), error: null };
  } catch (error) {
    console.error("createRedirectAction error:", error);
    return {
      data: null,
      error: error instanceof Error ? error.message : "Không tạo được chuyển hướng",
    };
  }
}

export async function updateRedirectAction(input: UpdateRedirectInput) {
  if (!GO_API_URL) return { data: null, error: "GO_API_URL is not configured" };
  try {
    const { id, toPath, note, isActive } = input;
    const res = await fetch(`${GO_API_URL}/admin/redirects/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
      body: JSON.stringify({ to_path: toPath, note, is_active: isActive }),
    });
    if (!res.ok)
      return {
        data: null,
        error: await errorMessage(res, "Không cập nhật được chuyển hướng"),
      };
    return { data: mapDraft((await res.json()) as GoDraft), error: null };
  } catch (error) {
    console.error("updateRedirectAction error:", error);
    return {
      data: null,
      error: error instanceof Error ? error.message : "Không cập nhật được chuyển hướng",
    };
  }
}

export async function deleteRedirectAction(id: string) {
  if (!GO_API_URL) return { error: "GO_API_URL is not configured" };
  try {
    const res = await fetch(`${GO_API_URL}/admin/redirects/${id}`, {
      method: "DELETE",
      headers: await authHeaders(),
    });
    if (!res.ok) return { error: await errorMessage(res, "Không xóa được chuyển hướng") };
    return { error: null };
  } catch (error) {
    console.error("deleteRedirectAction error:", error);
    return {
      error: error instanceof Error ? error.message : "Không xóa được chuyển hướng",
    };
  }
}

// ---- Routing 1.7: create/update/delete above only write the draft. The draft
// takes effect when published; each publish is a version that can be restored.

interface GoDraft {
  from_path: string;
  action: RedirectDraft["action"];
  to_path: string;
  is_active: boolean;
  note: string;
  restored_from: number | null;
  drafted_by: string;
  drafted_at: string;
}

interface GoState {
  to_path: string;
  is_active: boolean;
  source: RedirectSource;
  note: string;
}

interface GoChange {
  seq: number;
  from_path: string;
  before: GoState | null;
  after: GoState | null;
  actor: string;
  actor_name: string;
  version_id: number | null;
  changed_at: string;
}

interface GoVersion {
  id: number;
  published_by: string;
  published_by_name: string;
  published_at: string;
  note: string;
  restored_from: number | null;
  changes: number;
}

interface GoRelease {
  committed: boolean;
  version: GoVersion;
  changes: GoChange[];
}

function mapDraft(d: GoDraft): RedirectDraft {
  return {
    fromPath: d.from_path,
    action: d.action,
    toPath: d.to_path,
    isActive: d.is_active,
    note: d.note,
    restoredFrom: d.restored_from,
    draftedBy: d.drafted_by,
    draftedAt: d.drafted_at,
  };
}

function mapState(s: GoState | null): RedirectState | null {
  return (
    s && {
      toPath: s.to_path,
      isActive: s.is_active,
      source: s.source,
      note: s.note,
    }
  );
}

function mapChange(c: GoChange): RedirectChange {
  return {
    seq: c.seq,
    fromPath: c.from_path,
    before: mapState(c.before),
    after: mapState(c.after),
    actor: c.actor,
    actorName: c.actor_name,
    versionId: c.version_id,
    changedAt: c.changed_at,
  };
}

function mapVersion(v: GoVersion): RedirectVersion {
  return {
    id: v.id,
    publishedBy: v.published_by,
    publishedByName: v.published_by_name,
    publishedAt: v.published_at,
    note: v.note,
    restoredFrom: v.restored_from,
    changes: v.changes,
  };
}

function mapRelease(r: GoRelease): RedirectRelease {
  return {
    committed: r.committed,
    version: mapVersion(r.version),
    changes: r.changes.map(mapChange),
  };
}

type Result<T> = { data: T | null; error: string | null };

// One call to the Go redirect admin API; `path` is under /admin/redirects.
async function callGo<T, G>(
  path: string,
  fallback: string,
  map: (body: G) => T,
  init: RequestInit = {},
): Promise<Result<T>> {
  if (!GO_API_URL) return { data: null, error: "GO_API_URL is not configured" };
  try {
    const res = await fetch(`${GO_API_URL}/admin/redirects${path}`, {
      cache: "no-store",
      ...init,
      headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    });
    if (!res.ok) return { data: null, error: await errorMessage(res, fallback) };
    const body = res.status === 204 ? (null as G) : ((await res.json()) as G);
    return { data: map(body), error: null };
  } catch (error) {
    console.error(`redirect API ${path} error:`, error);
    return {
      data: null,
      error: error instanceof Error ? error.message : fallback,
    };
  }
}

export async function getDraftAction() {
  return callGo("/draft", "Không tải được nháp", (b: { items: GoDraft[] }) => b.items.map(mapDraft));
}

export async function discardDraftAction(path?: string) {
  const q = path ? `?${new URLSearchParams({ path })}` : "";
  return callGo(`/draft${q}`, "Không bỏ được nháp", () => true, {
    method: "DELETE",
  });
}

export async function previewDraftAction() {
  return callGo("/draft/preview", "Không xem trước được nháp", mapRelease, {
    method: "POST",
  });
}

export async function publishDraftAction(note: string) {
  const res = await callGo("/draft/publish", "Không đưa lên được", mapRelease, {
    method: "POST",
    body: JSON.stringify({ note }),
  });
  if (res.data) revalidatePath("/admin/redirects");
  return res;
}

export async function getVersionsAction(limit = 50, offset = 0) {
  const q = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });
  return callGo(`/versions?${q}`, "Không tải được các phiên bản", (b: { items: GoVersion[]; total: number }) => ({
    items: b.items.map(mapVersion),
    total: b.total,
  }));
}

export async function getVersionAction(id: number) {
  return callGo(`/versions/${id}`, "Không tải được phiên bản", mapRelease);
}

export async function restoreVersionAction(id: number) {
  return callGo(
    `/versions/${id}/restore`,
    "Không khôi phục được",
    (b: { items: GoDraft[]; warnings: string[] }): RestoreResult => ({
      items: b.items.map(mapDraft),
      warnings: b.warnings,
    }),
    { method: "POST" },
  );
}

export async function getHistoryAction(path: string) {
  return callGo(`/history?${new URLSearchParams({ path })}`, "Không tải được lịch sử", (b: { items: GoChange[] }) =>
    b.items.map(mapChange),
  );
}
