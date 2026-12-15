// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { consumeSearchIntent, markSearchIntent } from "../search-intent";

describe("search intent (chỉ ghi từ khoá khách bấm tìm)", () => {
  beforeEach(() => window.sessionStorage.clear());

  it("không có cờ thì không ghi (mở URL ?search= trực tiếp)", () => {
    expect(consumeSearchIntent("may lanh")).toBe(false);
  });

  it("có cờ khớp thì ghi một lần rồi hết (refresh không ghi lại)", () => {
    markSearchIntent("Máy lạnh  Daikin");
    expect(consumeSearchIntent("Máy lạnh Daikin")).toBe(true);
    expect(consumeSearchIntent("Máy lạnh Daikin")).toBe(false);
  });

  it("cờ của từ khoá khác không dùng được", () => {
    markSearchIntent("daikin");
    expect(consumeSearchIntent("lg")).toBe(false);
  });

  it("không ném lỗi khi sessionStorage bị chặn", () => {
    const orig = Storage.prototype.getItem;
    Storage.prototype.getItem = () => {
      throw new Error("blocked");
    };
    try {
      expect(consumeSearchIntent("daikin")).toBe(false);
    } finally {
      Storage.prototype.getItem = orig;
    }
  });
});
