import { describe, expect, it } from "vitest";

import { shortenLabel } from "../shorten-label";

describe("nhãn biểu đồ giữ mã model ở cuối tên", () => {
  it("hai tên chỉ khác model thì nhãn vẫn khác nhau", () => {
    const a = shortenLabel("Máy lọc và cấp khí tươi thu hồi nhiệt NET.1000 (Menred)", 30);
    const b = shortenLabel("Máy lọc và cấp khí tươi thu hồi nhiệt NET.8000 (Menred)", 30);
    expect(a).toMatch(/^Máy lọc.*….*NET\.1000$/);
    expect(a).not.toBe(b);
    expect(a.length).toBeLessThanOrEqual(30);
  });

  it("bỏ hãng trong ngoặc ở đuôi để model không bị đẩy mất", () => {
    expect(shortenLabel("Máy lọc và cấp khí tươi thu hồi nhiệt N5.250A (Ebmpapst) (Menred)", 30)).toMatch(/N5\.250A$/);
  });

  it("tên ngắn giữ nguyên, tên không có khoảng trắng vẫn bị cắt vừa", () => {
    expect(shortenLabel("Máy lạnh LG", 30)).toBe("Máy lạnh LG");
    expect(shortenLabel("x".repeat(40), 30)).toHaveLength(30);
  });
});
