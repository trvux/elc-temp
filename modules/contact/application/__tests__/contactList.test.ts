import { describe, expect, it } from "vitest";

import type { Contact } from "../../domain/types";
import {
  buildContactList,
  contactListHref,
  NEW_ID,
  PAGE_SIZE,
  parseContactListParams,
  typeLabel,
} from "../contactList";

function contact(over: Partial<Contact> = {}): Contact {
  return {
    id: "x",
    type: "phone",
    label: "Hotline",
    value: "0789978898",
    isActive: true,
    orderIndex: 0,
    href: "tel:0789978898",
    isExternal: false,
    ...over,
  };
}

describe("parseContactListParams", () => {
  it("đọc tham số hợp lệ", () => {
    expect(
      parseContactListParams({ hien: "an", loai: "zalo", q: " 0789 ", trang: "2", id: "abc" }),
    ).toEqual({ visibility: "hidden", type: "zalo", q: "0789", page: 2, id: "abc" });
  });

  it("bỏ giá trị lạ, về mặc định", () => {
    expect(parseContactListParams({ hien: "x", loai: "fax", trang: "-1" })).toEqual({
      visibility: null,
      type: null,
      q: "",
      page: 1,
      id: null,
    });
  });

  it("nhận id 'moi' để mở form thêm", () => {
    expect(parseContactListParams({ id: NEW_ID }).id).toBe(NEW_ID);
  });
});

describe("contactListHref", () => {
  const base = parseContactListParams({});

  it("không tham số thì về gốc", () => {
    expect(contactListHref(base)).toBe("/admin/contacts");
  });

  it("đổi bộ lọc thì về trang 1 và đóng chi tiết", () => {
    const cur = { ...base, page: 3, id: "abc" };
    expect(contactListHref(cur, { type: "zalo" })).toBe("/admin/contacts?loai=zalo");
  });

  it("mở chi tiết giữ bộ lọc", () => {
    const cur = { ...base, visibility: "shown" as const, q: "zalo" };
    expect(contactListHref(cur, { id: "abc" })).toBe("/admin/contacts?hien=hien&q=zalo&id=abc");
  });
});

describe("buildContactList", () => {
  const all = [
    contact({ id: "a", type: "zalo", label: "Zalo", orderIndex: 2 }),
    contact({ id: "b", type: "phone", label: "Hotline", orderIndex: 1 }),
    contact({ id: "c", type: "email", label: "Mail", value: "a@b.vn", isActive: false, orderIndex: 1 }),
  ];
  const base = parseContactListParams({});

  it("sắp theo thứ tự hiển thị, cùng thứ tự thì theo tên loại", () => {
    expect(buildContactList(all, base).rows.map((c) => c.id)).toEqual(["b", "c", "a"]);
  });

  it("đếm theo hiện/ẩn sau khi lọc loại và tìm", () => {
    expect(buildContactList(all, base).counts).toEqual({ all: 3, shown: 2, hidden: 1 });
    expect(buildContactList(all, { ...base, type: "email" }).counts).toEqual({
      all: 1,
      shown: 0,
      hidden: 1,
    });
  });

  it("lọc hiện/ẩn", () => {
    expect(buildContactList(all, { ...base, visibility: "hidden" }).rows.map((c) => c.id)).toEqual([
      "c",
    ]);
  });

  it("tìm theo nhãn, giá trị, tên loại; không phân biệt dấu", () => {
    expect(buildContactList(all, { ...base, q: "a@b" }).rows.map((c) => c.id)).toEqual(["c"]);
    expect(buildContactList(all, { ...base, q: "dien thoai" }).rows.map((c) => c.id)).toEqual([
      "b",
    ]);
    expect(buildContactList(all, { ...base, q: "ZALO" }).rows.map((c) => c.id)).toEqual(["a"]);
  });

  it("chia trang và kẹp trang vượt quá", () => {
    const many = Array.from({ length: PAGE_SIZE + 1 }, (_, i) =>
      contact({ id: String(i), orderIndex: i }),
    );
    const view = buildContactList(many, { ...base, page: 9 });
    expect(view).toMatchObject({ page: 2, pageCount: 2, total: PAGE_SIZE + 1 });
    expect(view.rows).toHaveLength(1);
  });
});

describe("typeLabel", () => {
  it("tên tiếng Việt, loại lạ giữ nguyên", () => {
    expect(typeLabel("phone")).toBe("Điện thoại");
    expect(typeLabel("line")).toBe("line");
  });
});
