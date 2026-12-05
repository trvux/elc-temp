/**
 * The search term to record for a listing page, or null. A search narrowed by
 * filters is skipped: its result count says nothing about the term.
 */
export function trackableSearch(params: Record<string, string | string[] | undefined>): string | null {
  const narrowed = Object.keys(params).some(
    (key) => key === "min_price" || key === "max_price" || key === "brand_ids" || key.startsWith("attr_"),
  );
  const raw = params.search;
  const term = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  return !narrowed && term ? term : null;
}
