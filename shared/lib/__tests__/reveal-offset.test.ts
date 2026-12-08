import { describe, expect, it } from "vitest";

import { revealOffset } from "@/shared/lib/reveal-offset";

const box = { top: 78, bottom: 373 };

describe("revealOffset", () => {
  it("đã nằm trong vùng thấy (trừ lề) thì không cuộn", () => {
    expect(revealOffset(box, { top: 200, bottom: 260 }, 16)).toBe(0);
  });

  it("bị che phía dưới (ô Thứ tự khi bàn phím mở) thì cuộn xuống vừa đủ", () => {
    expect(revealOffset(box, { top: 532, bottom: 568 }, 16)).toBe(568 - (373 - 16));
  });

  it("bị khuất phía trên thì cuộn lên", () => {
    expect(revealOffset(box, { top: 40, bottom: 80 }, 16)).toBe(40 - (78 + 16));
  });

  it("cao hơn vùng thấy thì ưu tiên đầu ô", () => {
    expect(revealOffset(box, { top: 300, bottom: 700 }, 16)).toBe(300 - (78 + 16));
  });
});
