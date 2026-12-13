"use server";

import { PUBLIC_KIND_ORDER, type PublicSearchHit, type PublicSearchKind } from "@/shared/lib/public-search";

// Hộp tìm ⌘K ở header public (elc-temp#245) gọi GET /search của elc-go (#143): công khai, 60 req/phút/IP,
// tối đa 5 dòng mỗi loại, path lấy từ bảng urls. Lỗi bất kỳ thì trả [] để hộp không vỡ
// (dòng "Xem tất cả kết quả" vẫn dùng được).
const KINDS = new Set<string>(PUBLIC_KIND_ORDER);
const TIMEOUT_MS = 4000;

function toHit(row: unknown): PublicSearchHit | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  const { kind, id, title, meta, path } = r;
  if (typeof kind !== "string" || !KINDS.has(kind)) return null; // kind lạ (ví dụ brand) bị bỏ
  if (typeof id !== "string" || !id || typeof title !== "string" || !title) return null;
  // path chỉ là đường dẫn trong site: chặn "https://…" và "//host" trước khi đưa vào router.push.
  if (typeof path !== "string" || !path.startsWith("/") || path.startsWith("//")) return null;
  return { kind: kind as PublicSearchKind, id, title, ...(typeof meta === "string" && meta ? { meta } : {}), path };
}

export async function publicSearchAction(query: string): Promise<PublicSearchHit[]> {
  const q = query.trim();
  const base = process.env.GO_API_URL;
  if ([...q].length < 2 || !base) return [];
  try {
    const res = await fetch(`${base}/search?q=${encodeURIComponent(q)}`, { cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) return [];
    const body: unknown = await res.json();
    return Array.isArray(body) ? body.map(toHit).filter((h): h is PublicSearchHit => h !== null) : [];
  } catch {
    return [];
  }
}
