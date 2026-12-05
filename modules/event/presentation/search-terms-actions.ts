"use server";

import { authHeaders } from "@/shared/lib/go-api";
import type { SearchTerm } from "../domain";

const GO_API_URL = process.env.GO_API_URL;

interface GoSearchTerm {
  term: string;
  page_path: string;
  searches: number;
  zero_results: number;
  last_results: number;
  last_at: string;
}

export async function getSearchTermsAction(zeroOnly: boolean): Promise<{ data: SearchTerm[]; error: string | null }> {
  const fallback = "Không tải được từ khoá tìm kiếm";
  if (!GO_API_URL) return { data: [], error: "GO_API_URL is not configured" };
  try {
    const res = await fetch(`${GO_API_URL}/admin/search-terms${zeroOnly ? "?zero=true" : ""}`, {
      headers: await authHeaders(),
      cache: "no-store",
    });
    if (!res.ok) return { data: [], error: fallback };
    const { items } = (await res.json()) as { items: GoSearchTerm[] };
    return {
      data: items.map((t) => ({
        term: t.term,
        pagePath: t.page_path,
        searches: t.searches,
        zeroResults: t.zero_results,
        lastResults: t.last_results,
        lastAt: t.last_at,
      })),
      error: null,
    };
  } catch (error) {
    console.error("getSearchTermsAction error:", error);
    return { data: [], error: fallback };
  }
}
