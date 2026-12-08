import { describe, expect, it } from "vitest";

import { PRODUCT_STATUS } from "../../domain/constants";
import { saveNote } from "../productSaveNote";

describe("saveNote", () => {
  it("nháp/chờ duyệt: báo lưu trước rồi mới đổi trạng thái", () => {
    expect(saveNote(true, PRODUCT_STATUS.DRAFT)).toBe("Có thay đổi chưa lưu. Lưu xong mới đổi trạng thái được.");
    expect(saveNote(false, PRODUCT_STATUS.PROPOSED)).toBe("Mọi thay đổi đã lưu.");
  });
  it("đang hiện: nói rõ lưu là khách thấy ngay (không qua duyệt)", () => {
    expect(saveNote(true, PRODUCT_STATUS.PUBLISHED)).toMatch(/khách thấy ngay/);
    expect(saveNote(false, PRODUCT_STATUS.PUBLISHED)).toMatch(/đang hiện/i);
  });
});
