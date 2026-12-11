import { describe, expect, it } from "vitest";

import { contactLines } from "../contactLines";

describe("dòng liên hệ ở pane Cần xử lý (#177)", () => {
  it("có tên và số: giữ nguyên", () => {
    expect(contactLines({ name: "Thư", phone: "0900000000", channel: "form" })).toEqual({
      title: "Thư",
      detail: "0900000000",
    });
  });

  it("khách bấm Zalo, không tên không số: không để dòng trống", () => {
    expect(contactLines({ name: "", phone: "", channel: "zalo" })).toEqual({
      title: "Chưa có tên",
      detail: "Qua Zalo",
    });
  });
});
