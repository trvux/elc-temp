import { describe, expect, it } from "vitest";

import {
  crumbOf,
  hitHref,
  matchPages,
  navGroupsFor,
  splitMatch,
} from "@/shared/lib/admin-nav";

describe("crumbOf", () => {
  it("Tổng quan chỉ một cấp", () => {
    expect(crumbOf("/admin")).toEqual({ group: null, label: "Tổng quan" });
  });

  it("trang trong nhóm có tên nhóm", () => {
    expect(crumbOf("/admin/brands")).toEqual({
      group: "Sản phẩm",
      label: "Thương hiệu",
    });
  });

  it("trang con lấy mục dài nhất khớp", () => {
    expect(crumbOf("/admin/products/abc")).toEqual({
      group: "Sản phẩm",
      label: "Sản phẩm",
    });
  });

  it("tài khoản không thuộc nhóm", () => {
    expect(crumbOf("/admin/account")).toEqual({
      group: null,
      label: "Tài khoản",
    });
  });
});

describe("navGroupsFor", () => {
  it("user thường không thấy nhóm Quản trị", () => {
    expect(navGroupsFor("user").map((g) => g.label)).not.toContain("Quản trị");
  });

  it("admin thấy Quản lý người dùng và Định tuyến", () => {
    const admin = navGroupsFor("admin").find((g) => g.label === "Quản trị");
    expect(admin?.items.map((i) => i.label)).toEqual([
      "Quản lý người dùng",
      "Định tuyến",
    ]);
  });
});

describe("matchPages", () => {
  it("ô trống thì không gợi ý gì (như Rex)", () => {
    expect(matchPages("", "admin")).toEqual([]);
  });

  it("gõ không dấu vẫn ra trang có dấu", () => {
    expect(matchPages("thuong hieu", "admin").map((p) => p.label)).toContain(
      "Thương hiệu",
    );
  });

  it("không gợi ý trang người đó không vào được", () => {
    expect(matchPages("dinh tuyen", "user")).toEqual([]);
  });
});

describe("hitHref", () => {
  it("sản phẩm mở thẳng trang sửa", () => {
    expect(hitHref({ kind: "product", id: "p1", title: "Daikin FTKF" })).toBe(
      "/admin/products/p1",
    );
  });

  it("loại khác mở trang danh sách kèm ?q=", () => {
    expect(hitHref({ kind: "news", id: "n1", title: "Bảo trì máy lạnh" })).toBe(
      "/admin/news?q=B%E1%BA%A3o%20tr%C3%AC%20m%C3%A1y%20l%E1%BA%A1nh",
    );
  });
});

describe("splitMatch", () => {
  it("tách phần khớp, không phân biệt dấu", () => {
    expect(splitMatch("Máy lạnh Daikin", "may")).toEqual([
      { text: "Máy", hit: true },
      { text: " lạnh Daikin", hit: false },
    ]);
  });

  it("không khớp thì trả nguyên", () => {
    expect(splitMatch("Daikin", "xyz")).toEqual([
      { text: "Daikin", hit: false },
    ]);
  });
});
