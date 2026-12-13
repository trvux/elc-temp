import { describe, expect, it } from "vitest";

import { ADMIN_UI_NEW, canPreviewPublicUi, defaultThemeFor, isAdminUiNew, isPublicUiNew } from "../admin-ui";

describe("sáng/tối mặc định: theo máy người xem, không cần nút (13/12)", () => {
  it("khách không có cookie nào: theo máy", () => {
    expect(defaultThemeFor(undefined)).toBe("system");
    expect(defaultThemeFor(ADMIN_UI_NEW)).toBe("system");
    expect(defaultThemeFor(undefined, "rex")).toBe("system");
  });
  it("chỉ khi cố ý chọn bản cũ (admin_ui=old hoặc public_ui=old) mới giữ sáng", () => {
    expect(defaultThemeFor("old")).toBe("light");
    expect(defaultThemeFor(undefined, "old")).toBe("light");
  });
});

describe("isPublicUiNew: trang công khai mặc định bản mới (13/12)", () => {
  it("không cookie hoặc giá trị lạ: bản mới", () => {
    expect(isPublicUiNew(undefined)).toBe(true);
    expect(isPublicUiNew("rex")).toBe(true);
    expect(isPublicUiNew("abc")).toBe(true);
  });
  it('chỉ "old": bản cũ', () => expect(isPublicUiNew("old")).toBe(false));
});

describe("isAdminUiNew: bản mới là mặc định (12/12)", () => {
  it("không có cookie: bản mới", () => expect(isAdminUiNew(undefined)).toBe(true));
  it('cookie "rex": bản mới', () => expect(isAdminUiNew("rex")).toBe(true));
  it('chỉ cookie "old": bản cũ', () => expect(isAdminUiNew("old")).toBe(false));
  it("giá trị lạ: bản mới (không vô tình ra bản cũ)", () => expect(isAdminUiNew("abc")).toBe(true));
});

describe("canPreviewPublicUi: chỉ tài khoản được chốt", () => {
  it("đúng email (không phân biệt hoa thường/khoảng trắng): được", () => {
    expect(canPreviewPublicUi("huynhdong1115@gmail.com")).toBe(true);
    expect(canPreviewPublicUi(" HuynhDong1115@Gmail.com ")).toBe(true);
  });
  it("email khác, rỗng, null: không", () => {
    expect(canPreviewPublicUi("khac@gmail.com")).toBe(false);
    expect(canPreviewPublicUi("")).toBe(false);
    expect(canPreviewPublicUi(null)).toBe(false);
    expect(canPreviewPublicUi(undefined)).toBe(false);
  });
});
