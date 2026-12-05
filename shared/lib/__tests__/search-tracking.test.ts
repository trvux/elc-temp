import { describe, expect, it } from "vitest";
import { trackableSearch } from "@/modules/event/domain/search";

describe("trackableSearch", () => {
  it("returns the typed term", () => {
    expect(trackableSearch({ search: " daikin 1.5hp " })).toBe("daikin 1.5hp");
    expect(trackableSearch({ search: "daikin", sort_by: "price_asc" })).toBe("daikin");
    expect(trackableSearch({ search: "daikin", utm_source: "zalo" })).toBe("daikin");
  });

  // With a filter on, "0 results" may be the filter's doing, not the term's.
  it.each(["min_price", "max_price", "brand_ids", "attr_phan_khuc_hp"])("skips a search narrowed by %s", (key) => {
    expect(trackableSearch({ search: "daikin", [key]: "1" })).toBeNull();
  });

  it("skips pages without a search", () => {
    expect(trackableSearch({})).toBeNull();
    expect(trackableSearch({ search: "  " })).toBeNull();
  });
});
