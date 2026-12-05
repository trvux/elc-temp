/**
 * Whether the page at this path is served noindex. The Go API decides
 * (GET /indexability), the same rule that leaves it out of the sitemap.
 */
export async function isNoindex(path: string): Promise<boolean> {
  const res = await fetch(`${process.env.GO_API_URL}/indexability?path=${encodeURIComponent(path)}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`indexability: API answered ${res.status}`);
  const { index } = (await res.json()) as { index: boolean };
  return !index;
}
