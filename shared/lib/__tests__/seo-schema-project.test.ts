import { describe, expect, it } from "vitest";
import { SEOSchema } from "../seo-schema";

describe("SEOSchema.getProject", () => {
  it("never emits a self-authored Review or a client name", () => {
    const s = SEOSchema.getProject({ title: "Villa A", slug: "villa-a" }) as Record<string, unknown>;
    expect(s).not.toHaveProperty("review");
    expect(JSON.stringify(s)).not.toMatch(/clientName|reviewBody/);
  });

  it("omits empty optional fields entirely", () => {
    const s = SEOSchema.getProject({ title: "Villa A", slug: "villa-a", serviceTypes: [], brands: [] }) as Record<string, unknown>;
    expect(s).not.toHaveProperty("areaServed");
    expect(s).not.toHaveProperty("serviceType");
    expect(s).not.toHaveProperty("brand");
  });

  it("derives areaServed, serviceType and brand only from typed data", () => {
    const s = SEOSchema.getProject({
      title: "Villa A",
      slug: "villa-a",
      province: "TP. Hồ Chí Minh",
      serviceTypes: ["Điều hòa VRV"],
      brands: ["Daikin"],
    }) as Record<string, any>;
    expect(s.areaServed).toEqual({ "@type": "AdministrativeArea", name: "TP. Hồ Chí Minh" });
    expect(s.serviceType).toEqual(["Điều hòa VRV"]);
    expect(s.brand).toEqual([{ "@type": "Brand", name: "Daikin" }]);
  });

  it("gives the page node a dateModified and points at the Service", () => {
    const w = SEOSchema.getProjectWebPage({ slug: "villa-a", title: "Villa A", dateModified: "2026-11-07T00:00:00Z" }) as Record<string, any>;
    expect(w["@type"]).toBe("WebPage");
    expect(w.dateModified).toBe("2026-11-07T00:00:00Z");
    expect(w.mainEntity["@id"]).toMatch(/\/du-an\/villa-a#service$/);
  });
});
