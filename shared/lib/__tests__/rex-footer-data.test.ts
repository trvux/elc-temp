import { describe, expect, it } from "vitest";
import { buildFooterData } from "../rex-footer-data";

const page = (slug: string, title = slug) => ({ slug, title });

describe("buildFooterData (chân trang khung public mới, elc-temp#115)", () => {
  it("tách trang pháp lý (chinh-sach-) khỏi trang công ty", () => {
    const { columns } = buildFooterData({ pages: [page("quy-trinh", "Quy trình"), page("chinh-sach-bao-mat", "Bảo mật")] });
    const company = columns.find((c) => c.title === "Công ty")!;
    const legal = columns.find((c) => c.title === "Pháp lý")!;
    expect(company.links).toContainEqual(["Quy trình", "/quy-trinh"]);
    expect(company.links.map(([, h]) => h)).not.toContain("/chinh-sach-bao-mat");
    expect(legal.links).toEqual([["Bảo mật", "/chinh-sach-bao-mat"]]);
  });

  it("không tạo cột rỗng: không có nhóm sản phẩm hay trang pháp lý thì không có cột đó", () => {
    const titles = buildFooterData({ pages: [page("a")] }).columns.map((c) => c.title);
    expect(titles).not.toContain("Sản phẩm");
    expect(titles).not.toContain("Pháp lý");
    expect(titles).toContain("Dịch vụ, dự án");
  });

  it("nhóm sản phẩm và loại dự án trỏ đúng đường dẫn hiện có", () => {
    const { columns } = buildFooterData({
      groups: [{ slug: "may-lanh", name: "Máy lạnh" }],
      projectTypes: [{ slug: "biet-thu", name: "Biệt thự" }],
    });
    expect(columns.find((c) => c.title === "Sản phẩm")!.links).toEqual([["Máy lạnh", "/san-pham/may-lanh"]]);
    expect(columns.find((c) => c.title === "Dịch vụ, dự án")!.links).toEqual([["Dịch vụ", "/dich-vu"], ["Biệt thự", "/du-an/biet-thu"]]);
  });

  it("liên hệ: chỉ số gọi, thư và mạng xã hội đang bật; bỏ loại khác và mục tắt", () => {
    const c = (type: string, value: string, extra = {}) => ({ type, label: null, value, href: `x:${value}`, isActive: true, ...extra });
    const { contact } = buildFooterData({
      contacts: [c("phone", "0900"), c("zalo", "z"), c("fax", "f"), c("email", "a@x.vn", { isActive: false })],
    });
    expect(contact.map((x) => x.label)).toEqual(["0900", "z"]);
  });

  it("chi nhánh chỉ giữ tên và địa chỉ", () => {
    const { branches } = buildFooterData({ branches: [{ name: "Q1", address: "1 A", phone: "9" } as never] });
    expect(branches).toEqual([{ name: "Q1", address: "1 A" }]);
  });
});
