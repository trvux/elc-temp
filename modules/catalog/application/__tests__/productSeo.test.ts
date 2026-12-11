import { describe, expect, it } from "vitest";

import { SEO_DESC_MAX, SEO_TITLE_MAX, lengthState, seoPreview, suggestDescription } from "../productSeo";

const doc = (t: string) => ({ type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: t }] }] });

describe("lengthState", () => {
  it("ok khi còn xa, near khi từ 90% giới hạn, over khi vượt", () => {
    expect(lengthState("a".repeat(50), 70)).toBe("ok");
    expect(lengthState("a".repeat(63), 70)).toBe("near");
    expect(lengthState("a".repeat(70), 70)).toBe("near");
    expect(lengthState("a".repeat(71), 70)).toBe("over");
  });
  it("đếm ký tự Unicode đúng (dấu tiếng Việt không tính đôi)", () => {
    expect(lengthState("Máy lạnh".normalize("NFD"), 8)).toBe("near");
  });
});

describe("seoPreview", () => {
  const base = { name: "Máy lạnh Daikin 2HP", slug: "may-lanh-daikin-2hp", description: doc("Mô tả dài của sản phẩm.") };
  it("dùng tiêu đề và mô tả SEO khi có", () => {
    const p = seoPreview({ ...base, metaTitle: " Daikin 2HP chính hãng ", metaDescription: "Mua Daikin giá tốt" });
    expect(p.title).toBe("Daikin 2HP chính hãng");
    expect(p.titleSource).toBe("seo");
    expect(p.description).toBe("Mua Daikin giá tốt");
    expect(p.descriptionSource).toBe("seo");
    expect(p.path).toBe("/san-pham/may-lanh-daikin-2hp");
  });
  it("để trống thì lấy tên sản phẩm và đoạn đầu của mô tả (khớp trang công khai)", () => {
    const p = seoPreview({ ...base, metaTitle: "", metaDescription: "  " });
    expect(p.title).toBe("Máy lạnh Daikin 2HP");
    expect(p.titleSource).toBe("name");
    expect(p.description).toBe("Mô tả dài của sản phẩm.");
    expect(p.descriptionSource).toBe("excerpt");
  });
  it("không có gì để lấy thì mô tả rỗng, nguồn none", () => {
    const p = seoPreview({ ...base, description: null, metaTitle: null, metaDescription: null });
    expect(p.description).toBe("");
    expect(p.descriptionSource).toBe("none");
  });
});

describe("suggestDescription", () => {
  it("cắt ở SEO_DESC_MAX ký tự theo ranh giới từ", () => {
    const s = suggestDescription(doc("từ ".repeat(200)))!;
    expect(s.length).toBeLessThanOrEqual(SEO_DESC_MAX);
  });
  it("mô tả rỗng thì không gợi ý", () => {
    expect(suggestDescription(null)).toBeUndefined();
  });
  it("hằng số giữ luật đã chốt", () => {
    expect(SEO_TITLE_MAX).toBe(70);
    expect(SEO_DESC_MAX).toBe(160);
  });
});
