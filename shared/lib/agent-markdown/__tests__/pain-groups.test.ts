import { describe, expect, it } from "vitest";

import { PAIN_GROUPS } from "@/shared/lib/home-content";
import { buildHomeMarkdown, buildLlmsIntro } from "../render";
import { BASE_URL } from "@/shared/lib/seo-schema";

describe("nỗi đau khách hay gặp", () => {
  it("mỗi nhóm có chủ đề, một đoạn và ít nhất một liên kết nội bộ", () => {
    expect(PAIN_GROUPS.length).toBeGreaterThanOrEqual(4);
    for (const g of PAIN_GROUPS) {
      expect(g.title.length).toBeGreaterThan(10);
      expect(g.text.length).toBeGreaterThan(60);
      expect(g.links.length).toBeGreaterThan(0);
      for (const l of g.links) expect(l.href).toMatch(/^\/(dich-vu|du-an|form)/);
    }
  });
  it("giọng theo voice.md: xưng ELC, không hứa số liệu hay thời gian", () => {
    const all = PAIN_GROUPS.map((g) => g.title + " " + g.text).join(" ");
    expect(all).not.toMatch(/chúng tôi|quý khách|EPC/i);
    expect(all).not.toMatch(/\d+\s*(ngày|giờ|phút|%)|cam kết|đảm bảo/i);
  });
  it("llms.txt nói khi nào dùng site cho vấn đề khách gặp, trỏ về trang chủ Markdown", () => {
    expect(buildLlmsIntro()).toMatch(/Fix a problem with an existing or planned air conditioning system/);
  });
  it("trang chủ Markdown có mục vấn đề khách hay gặp, link đầy đủ về trang đã có", () => {
    const md = buildHomeMarkdown({ contacts: [], branches: [], categories: [], services: [], brands: [] });
    expect(md).toContain("## Vấn đề khách hay gặp và cách ELC xử lý");
    for (const g of PAIN_GROUPS) {
      expect(md).toContain("### " + g.title);
      for (const l of g.links) expect(md).toContain(`[${l.label}](${BASE_URL}${l.href})`);
    }
  });
});

describe("llms.txt thuật ngữ", () => {
  it("nối máy lạnh trung tâm với VRV/VRF và khí tươi với ERV/HRV, nêu TPHCM", () => {
    const t = buildLlmsIntro();
    expect(t).toMatch(/máy lạnh trung tâm.*VRV \/ VRF/);
    expect(t).toMatch(/khí tươi.*ERV \/ HRV/);
    expect(t).toMatch(/TPHCM/);
  });
});
