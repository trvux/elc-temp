import { describe, expect, it } from "vitest";

import type { LedgerUrl } from "../../domain/types";
import { actionsFor, parseUrlListParams, urlListHref } from "../urlList";

const url = (over: Partial<LedgerUrl>): LedgerUrl => ({
  path: "/a",
  status: "undecided",
  keepGone: false,
  target: "",
  entityTable: "",
  note: "",
  changedAt: "2026-12-01T00:00:00Z",
  ...over,
});

describe("parseUrlListParams", () => {
  it("mặc định", () => {
    expect(parseUrlListParams({})).toEqual({ status: "all", q: "", page: 1, path: null });
  });
  it("đọc tham số hợp lệ, bỏ giá trị lạ", () => {
    expect(parseUrlListParams({ tt: "gone", q: " abc ", trang: "3", duong: "/x" })).toEqual({
      status: "gone",
      q: "abc",
      page: 3,
      path: "/x",
    });
    expect(parseUrlListParams({ tt: "noindex" }).status).toBe("noindex");
    expect(parseUrlListParams({ tt: "bậy", trang: "-1" })).toMatchObject({ status: "all", page: 1 });
  });
});

describe("urlListHref", () => {
  const base = { status: "all" as const, q: "", page: 1, path: null };
  it("chỉ ghi tham số khác mặc định", () => {
    expect(urlListHref(base)).toBe("/admin/urls");
    expect(urlListHref(base, { status: "live" })).toBe("/admin/urls?tt=live");
  });
  it("đổi lọc thì về trang 1 và đóng chi tiết", () => {
    const cur = { ...base, page: 4, path: "/x" };
    expect(urlListHref(cur, { q: "ab" })).toBe("/admin/urls?q=ab");
    expect(urlListHref(cur, { page: 5 })).toBe("/admin/urls?trang=5&duong=%2Fx");
  });
});

describe("actionsFor (khớp luật API)", () => {
  it("chưa quyết: chuyển hướng hoặc gỡ", () => {
    expect(actionsFor(url({ status: "undecided" }))).toEqual(["redirect", "gone"]);
  });
  it("nháp: gỡ, trừ khi đã giữ 410", () => {
    expect(actionsFor(url({ status: "draft" }))).toEqual(["gone"]);
    expect(actionsFor(url({ status: "draft", keepGone: true }))).toEqual(["undo"]);
  });
  it("đã gỡ: chuyển hướng hoặc hoàn tác", () => {
    expect(actionsFor(url({ status: "gone" }))).toEqual(["redirect", "undo"]);
  });
  it("hoạt động, chuyển hướng: không có", () => {
    expect(actionsFor(url({ status: "live" }))).toEqual([]);
    expect(actionsFor(url({ status: "redirect" }))).toEqual([]);
  });
});
