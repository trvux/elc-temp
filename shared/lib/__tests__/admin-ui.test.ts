import { describe, expect, it } from "vitest";

import { ADMIN_UI_NEW, defaultThemeFor } from "../admin-ui";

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
