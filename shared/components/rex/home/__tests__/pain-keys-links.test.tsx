import { describe, expect, it } from "vitest";

import { PAIN_TARGET, ROWS } from "../pain-keys";

const ROUTES = [
  "/dich-vu/dieu-hoa-trung-tam",
  "/dich-vu/he-thong-cap-gio-tuoi-thu-hoi-nhiet",
  "/dich-vu/ve-sinh-bao-tri-cac-dong-may-lanh",
  "/dich-vu/sua-chua-cac-dong-may-lanh",
  "/dich-vu/cung-cap-lap-dat-cac-dong-may-lanh",
  "/dich-vu/thu-cu-doi-moi-cac-dong-may-lanh",
  "/form",
];

describe("phím nỗi đau dẫn về trang gốc", () => {
  const all = ROWS.flatMap((r) => r.keys);
  it("mỗi phím có đúng một đích, đích là trang đã có, không phím nào thiếu hay thừa", () => {
    expect(all).toHaveLength(44);
    expect(new Set(all).size).toBe(all.length);
    for (const t of all) expect(ROUTES, t).toContain(PAIN_TARGET[t]);
    expect(Object.keys(PAIN_TARGET).sort()).toEqual([...all].sort());
  });
  it("các cặp dễ gán nhầm đúng đích: ồn và tiền điện tăng về vệ sinh bảo trì, báo giá phát sinh về /form", () => {
    expect(PAIN_TARGET["Máy ồn lúc ngủ"]).toBe("/dich-vu/ve-sinh-bao-tri-cac-dong-may-lanh");
    expect(PAIN_TARGET["Tiền điện tăng"]).toBe("/dich-vu/ve-sinh-bao-tri-cac-dong-may-lanh");
    expect(PAIN_TARGET["Báo giá phát sinh"]).toBe("/form");
    expect(PAIN_TARGET["Đổi máy không ai thu cũ"]).toBe("/dich-vu/thu-cu-doi-moi-cac-dong-may-lanh");
  });
});
