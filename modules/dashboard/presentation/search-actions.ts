"use server";

import { getProductsAction } from "@/modules/catalog/presentation/actions";
import { getBrandsAction } from "@/modules/brand/presentation/actions";
import { getCategoriesAction } from "@/modules/category/presentation/actions";
import { getInquiriesAction } from "@/modules/inquiry";
import { getNewsAction } from "@/modules/news/presentation/actions";
import { getProjectsAdminAction } from "@/modules/project/presentation/actions";
import { getServicesAction } from "@/modules/service/presentation/actions";
import { authRepo } from "@/modules/auth/infrastructure/authRepo";
import { getCurrentUser } from "@/modules/auth/server";
import type { SearchHit } from "@/shared/lib/admin-nav";

const PER_KIND = 5;

/**
 * Tìm nội dung cho hộp ⌘K của admin: gọi API `search` sẵn có của từng loại song song,
 * mỗi loại tối đa 5. Loại nào lỗi thì bỏ loại đó, không làm hỏng cả hộp.
 */
export async function adminSearchAction(query: string): Promise<SearchHit[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const user = await getCurrentUser(authRepo);
  if (!user || user.role === "member") return [];

  const settle = await Promise.allSettled([
    getProductsAction({ search: q, limit: PER_KIND }).then((r) =>
      (r.data ?? []).slice(0, PER_KIND).map((p): SearchHit => ({ kind: "product", id: p.id, title: p.name })),
    ),
    getNewsAction({ search: q, limit: PER_KIND, includeDeleted: false }).then((r) =>
      (r.data ?? []).slice(0, PER_KIND).map((n): SearchHit => ({
        kind: "news",
        id: n.id,
        title: n.title,
        meta: n.isPublished ? undefined : "Nháp",
      })),
    ),
    getProjectsAdminAction({ search: q, limit: PER_KIND }).then((r) =>
      (r.data ?? []).slice(0, PER_KIND).map((p): SearchHit => ({
        kind: "project",
        id: p.id,
        title: p.title,
        meta: p.isPublished ? undefined : "Nháp",
      })),
    ),
    getServicesAction({ search: q }).then((r) =>
      (r.data ?? []).slice(0, PER_KIND).map((s): SearchHit => ({ kind: "service", id: s.id, title: s.title })),
    ),
    getCategoriesAction({ search: q, limit: PER_KIND }).then((r) =>
      (r.data ?? []).slice(0, PER_KIND).map((c): SearchHit => ({ kind: "category", id: c.id, title: c.name })),
    ),
    getBrandsAction({ search: q, limit: PER_KIND }).then((r) =>
      (r.data ?? []).slice(0, PER_KIND).map((b): SearchHit => ({ kind: "brand", id: b.id, title: b.name })),
    ),
    getInquiriesAction({ search: q }).then((r) =>
      (r.data ?? []).slice(0, PER_KIND).map((i): SearchHit => ({ kind: "inquiry", id: i.id, title: i.name, meta: i.phone })),
    ),
  ]);

  return settle.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
}
