import { describe, expect, it } from "vitest";
import { ORGANIZATION_DESCRIPTION, SEOSchema } from "@/shared/lib/seo-schema";

describe("SEOSchema.getOrganization", () => {
  it("includes a non-trivial description", () => {
    const org = SEOSchema.getOrganization([], []);
    expect(org.description).toBe(ORGANIZATION_DESCRIPTION);
    expect(org.description.length).toBeGreaterThan(50);
  });
});

describe("SEOSchema.getOrganization: từ khách hay gọi", () => {
  it("knowsAbout nối máy lạnh trung tâm với VRV/VRF và khí tươi với ERV/HRV", () => {
    const org = SEOSchema.getOrganization([], []);
    for (const t of ["Máy lạnh trung tâm", "VRV", "VRF", "ERV", "HRV", "Khí tươi"]) {
      expect(org.knowsAbout).toContain(t);
    }
  });
  it("alternateName có tên ngắn và areaServed còn nguyên", () => {
    const org = SEOSchema.getOrganization([], []);
    expect(org.alternateName).toContain("Điện máy ELC");
    expect(org.areaServed).toBeDefined();
  });
});
