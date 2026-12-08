import { describe, expect, it } from "vitest";

import { PRODUCT_STATUS } from "../../domain/constants";
import { linesFor, statusActions, statusNote } from "../productEdit";

const kinds = (status: Parameters<typeof statusActions>[0], role: string) =>
  statusActions(status, role).map((a) => a.kind);

describe("statusActions", () => {
  it("nháp: nhân viên gửi duyệt; admin duyệt thẳng không được (Go chỉ cho draft → proposed)", () => {
    expect(kinds(PRODUCT_STATUS.DRAFT, "user")).toEqual(["submit"]);
    expect(kinds(PRODUCT_STATUS.DRAFT, "admin")).toEqual(["submit"]);
  });

  it("chờ duyệt: chỉ người có content:publish được duyệt/từ chối", () => {
    expect(kinds(PRODUCT_STATUS.PROPOSED, "user")).toEqual([]);
    expect(kinds(PRODUCT_STATUS.PROPOSED, "admin")).toEqual(["approve", "reject"]);
    expect(kinds(PRODUCT_STATUS.PROPOSED, "super_admin")).toEqual(["approve", "reject"]);
  });

  it("đang hiện: admin ngừng bán; nhân viên không có nút", () => {
    expect(kinds(PRODUCT_STATUS.PUBLISHED, "user")).toEqual([]);
    expect(kinds(PRODUCT_STATUS.PUBLISHED, "admin")).toEqual(["archive"]);
  });

  it("ngừng bán: admin mở bán lại", () => {
    expect(kinds(PRODUCT_STATUS.ARCHIVED, "user")).toEqual([]);
    expect(kinds(PRODUCT_STATUS.ARCHIVED, "admin")).toEqual(["unarchive"]);
  });

  it("vai trò lạ không có nút nào", () => {
    expect(kinds(PRODUCT_STATUS.DRAFT, "guest")).toEqual([]);
  });

  it("nút đầu là nút chính, có nhãn tiếng Việt", () => {
    const [first, second] = statusActions(PRODUCT_STATUS.PROPOSED, "admin");
    expect(first).toMatchObject({ kind: "approve", label: "Duyệt và hiện", primary: true });
    expect(second).toMatchObject({ kind: "reject", label: "Trả về nháp", primary: false });
  });
});

describe("statusNote", () => {
  it("nói rõ khách có thấy không", () => {
    expect(statusNote(PRODUCT_STATUS.DRAFT)).toMatch(/chưa hiện/i);
    expect(statusNote(PRODUCT_STATUS.PROPOSED)).toMatch(/chờ/i);
    expect(statusNote(PRODUCT_STATUS.PUBLISHED)).toMatch(/khách đang thấy/i);
    expect(statusNote(PRODUCT_STATUS.ARCHIVED)).toMatch(/đường dẫn vẫn mở/i);
  });
});

describe("linesFor", () => {
  const L = (id: string, brandId: string, categoryId: string | null, tierRank = 0) => ({
    id,
    brandId,
    categoryId,
    code: id.toUpperCase(),
    name: `Dòng ${id}`,
    tierRank,
  });
  const lines = [
    L("a", "daikin", "may-lanh", 2),
    L("b", "daikin", null, 1),
    L("c", "daikin", "tu-lanh"),
    L("d", "lg", "may-lanh"),
  ];

  it("chỉ dòng của hãng đang chọn, khớp danh mục hoặc không gắn danh mục, xếp theo bậc", () => {
    expect(linesFor(lines, "daikin", "may-lanh").map((l) => l.id)).toEqual(["b", "a"]);
  });

  it("chưa chọn hãng thì không có dòng nào", () => {
    expect(linesFor(lines, "", "may-lanh")).toEqual([]);
  });

  it("chưa chọn danh mục thì lấy mọi dòng của hãng", () => {
    expect(linesFor(lines, "daikin", "").map((l) => l.id)).toEqual(["c", "b", "a"]);
  });
});
