// Routing 1.7 (elc-temp#70): hand edits wait in a shared draft until published;
// each publish is a numbered version that can be restored.
import type { RedirectSource } from "./types";

export type DraftAction = "upsert" | "delete";

export interface RedirectDraft {
  fromPath: string;
  action: DraftAction;
  toPath: string; // empty for a delete
  isActive: boolean;
  note: string;
  restoredFrom: number | null;
  draftedBy: string;
  draftedAt: string;
}

export interface RedirectState {
  toPath: string;
  isActive: boolean;
  source: RedirectSource;
  note: string;
}

// One row of history. before/after null: the redirect did not exist.
export interface RedirectChange {
  seq: number;
  fromPath: string;
  before: RedirectState | null;
  after: RedirectState | null;
  actor: string;
  actorName: string;
  versionId: number | null; // null: not made by a publish (slug change, SQL)
  changedAt: string;
}

export interface RedirectVersion {
  id: number;
  publishedBy: string;
  publishedByName: string;
  publishedAt: string;
  note: string;
  restoredFrom: number | null;
  changes: number;
}

// A publish, or its preview (committed false: nothing was kept).
export interface RedirectRelease {
  committed: boolean;
  version: RedirectVersion;
  changes: RedirectChange[];
}

export interface RestoreResult {
  items: RedirectDraft[];
  warnings: string[];
}

export function describeChange(before: RedirectState | null, after: RedirectState | null): string {
  if (!before && after) return `Thêm → ${after.toPath}`;
  if (before && !after) return `Xoá (đang → ${before.toPath})`;
  if (!before || !after) return "Không đổi";
  if (before.toPath !== after.toPath) return `Đổi đích ${before.toPath} → ${after.toPath}`;
  if (before.isActive !== after.isActive) return after.isActive ? "Bật" : "Tắt";
  if (before.note !== after.note) return "Sửa ghi chú";
  return "Không đổi";
}

export function describeDraft(d: RedirectDraft): string {
  if (d.action === "delete") return "Xoá";
  return `→ ${d.toPath}${d.isActive ? "" : " (tắt)"}`;
}

const ACTOR_LABEL: Record<string, string> = {
  "auto:slug": "Tự động (đổi slug)",
  sql: "SQL trực tiếp",
};

export function actorLabel(actor: string, name: string): string {
  return name || ACTOR_LABEL[actor] || actor;
}

// On/off as the admin should see it: a pending edit wins; a pending delete has no
// on/off of its own, so the published value stays.
export function pendingActive(draft: RedirectDraft | undefined, published: boolean): boolean {
  return draft && draft.action === "upsert" ? draft.isActive : published;
}
