import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Lớp phủ của hộp thoại, hộp cảnh báo, ngăn kéo (Sheet) và Drawer dùng `ink`. Chế độ tối thì `ink` là màu SÁNG,
// nên lớp phủ làm trang phía sau sáng lên thay vì tối đi. Mỗi lớp phủ phải có nền tối riêng cho chế độ tối.
const OVERLAYS = ["dialog", "alert-dialog", "sheet", "drawer"] as const;

describe("lớp phủ phía sau hộp thoại ở chế độ tối", () => {
  for (const name of OVERLAYS) {
    it(`${name}: có nền tối (paper) cho chế độ tối, không chỉ ink`, () => {
      const src = readFileSync(`shared/components/rex/ui/${name}.tsx`, "utf8");
      const line = src.split("\n").find((l) => l.includes("bg-ink/15"));
      expect(line, `${name}.tsx phải còn lớp phủ bg-ink/15`).toBeDefined();
      expect(line).toMatch(/dark:bg-paper\/\d+/);
    });
  }
});
