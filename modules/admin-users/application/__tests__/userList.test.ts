import { describe, expect, it } from "vitest";

import type { AdminUser } from "../../domain/types";
import { buildUserList, PAGE_SIZE, parseUserListParams, userListHref } from "../userList";

const u = (o: Partial<AdminUser>): AdminUser => ({
  id: "1", username: "", email: "a@x.vn", name: "An", phone: "", avatarUrl: "", role: "member",
  lastLoginAt: null, status: "active", ...o,
});
const p = (o: Record<string, string> = {}) => parseUserListParams(o);

describe("parseUserListParams", () => {
  it("reads known values and drops unknown ones", () => {
    expect(p({ q: " an ", loc: "quan-tri", trang: "2", id: "x" })).toEqual({ q: "an", filter: "admin", page: 2, id: "x" });
    expect(p({ loc: "?", trang: "0" })).toEqual({ q: "", filter: null, page: 1, id: null });
  });
});

describe("userListHref", () => {
  const base = p({ q: "an", trang: "2", id: "x" });
  it("writes only non-default params", () => {
    expect(userListHref(p())).toBe("/admin/users");
    expect(userListHref(base)).toBe("/admin/users?q=an&trang=2&id=x");
  });
  it("a filter change goes to page 1 and closes the detail", () => {
    expect(userListHref(base, { filter: "locked" })).toBe("/admin/users?loc=khoa&q=an");
  });
});

describe("buildUserList", () => {
  const all = [
    u({ id: "a", name: "Bình", role: "admin", lastLoginAt: "2026-12-05T00:00:00Z" }),
    u({ id: "b", name: "Cúc", role: "user", email: "cuc@x.vn", lastLoginAt: "2026-12-07T00:00:00Z" }),
    u({ id: "c", name: "Dũng", role: "super_admin", status: "disabled" }),
    u({ id: "d", name: "Em", role: "member", lastLoginAt: null }),
  ];
  it("staff first (super_admin, admin, user, member), then by name", () => {
    expect(buildUserList(all, p()).rows.map((x) => x.id)).toEqual(["c", "a", "b", "d"]);
  });
  it("searches name or email without accents", () => {
    expect(buildUserList(all, p({ q: "binh" })).rows.map((x) => x.id)).toEqual(["a"]);
    expect(buildUserList(all, p({ q: "cuc@" })).rows.map((x) => x.id)).toEqual(["b"]);
  });
  it("filters by role group and locked; admin group includes super_admin", () => {
    expect(buildUserList(all, p({ loc: "quan-tri" })).rows.map((x) => x.id)).toEqual(["c", "a"]);
    expect(buildUserList(all, p({ loc: "nhan-vien" })).rows.map((x) => x.id)).toEqual(["b"]);
    expect(buildUserList(all, p({ loc: "thanh-vien" })).rows.map((x) => x.id)).toEqual(["d"]);
    expect(buildUserList(all, p({ loc: "khoa" })).rows.map((x) => x.id)).toEqual(["c"]);
  });
  it("counts after search", () => {
    expect(buildUserList(all, p()).counts).toEqual({ all: 4, admin: 2, user: 1, member: 1, locked: 1 });
  });
  it("pages", () => {
    const many = Array.from({ length: PAGE_SIZE + 3 }, (_, i) => u({ id: String(i), name: `N${String(i).padStart(2, "0")}` }));
    const v = buildUserList(many, p({ trang: "9" }));
    expect(v.pageCount).toBe(2);
    expect(v.rows).toHaveLength(3);
  });
});
