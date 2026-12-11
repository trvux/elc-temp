import type { SearchTerm } from "../domain";

/** Trang Từ khoá tìm kiếm: bộ lọc nằm trên URL (`?ra0=1`). Dữ liệu ≤ 200 dòng nên lọc ở server Next. */
export interface SearchTermParams {
  zeroOnly: boolean;
}

type RawParams = Record<string, string | string[] | undefined>;

export function parseSearchTermParams(raw: RawParams): SearchTermParams {
  const v = Array.isArray(raw.ra0) ? raw.ra0[0] : raw.ra0;
  return { zeroOnly: v === "1" };
}

export function searchTermHref(params: SearchTermParams): string {
  return params.zeroOnly ? "/admin/search-terms?ra0=1" : "/admin/search-terms";
}

export function buildSearchTermList(data: SearchTerm[], params: SearchTermParams) {
  const zero = data.filter((t) => t.zeroResults > 0);
  return {
    rows: params.zeroOnly ? zero : data,
    counts: { all: data.length, zero: zero.length },
  };
}
