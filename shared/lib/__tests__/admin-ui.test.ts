import { describe, expect, it } from "vitest";

import { ADMIN_UI_NEW, canPreviewPublicUi, defaultThemeFor, isAdminUiNew } from "../admin-ui";

describe("sáng/tối mặc định theo công tắc giao diện", () => {
  it("giao diện mới theo máy của người xem", () => {
    expect(defaultThemeFor(ADMIN_UI_NEW)).toBe("system");
  });
  it("không có cookie hoặc giá trị khác: giữ sáng như trước, khách thường không đổi", () => {
    expect(defaultThemeFor(undefined)).toBe("light");
    expect(defaultThemeFor("old")).toBe("light");
    expect(defaultThemeFor("")).toBe("light");
  });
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
