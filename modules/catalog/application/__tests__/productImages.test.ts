import { describe, expect, it } from "vitest";

import {
  MAX_IMAGES,
  checkImageFile,
  makeCover,
  moveImage,
  removeImage,
  normalizeImages,
  setImageAlt,
  addImages,
} from "../productImages";

const img = (n: string, extra = {}) => ({
  url: `https://x/${n}.webp`,
  ...extra,
});
const urls = (l: { url: string }[]) =>
  l.map((i) => i.url.split("/").pop()!.replace(".webp", ""));

describe("moveImage", () => {
  const l = [img("a"), img("b"), img("c")];
  it("đổi chỗ lên/xuống", () => {
    expect(urls(moveImage(l, 2, 1))).toEqual(["a", "c", "b"]);
    expect(urls(moveImage(l, 0, 1))).toEqual(["b", "a", "c"]);
  });
  it("ra ngoài biên thì giữ nguyên, không đổi mảng gốc", () => {
    expect(urls(moveImage(l, 0, -1))).toEqual(["a", "b", "c"]);
    expect(urls(moveImage(l, 2, 3))).toEqual(["a", "b", "c"]);
    expect(urls(l)).toEqual(["a", "b", "c"]);
  });
});

describe("makeCover", () => {
  it("đưa ảnh lên đầu, các ảnh khác giữ thứ tự", () => {
    expect(urls(makeCover([img("a"), img("b"), img("c")], 2))).toEqual([
      "c",
      "a",
      "b",
    ]);
  });
  it("ảnh đầu rồi thì không đổi", () => {
    expect(urls(makeCover([img("a"), img("b")], 0))).toEqual(["a", "b"]);
  });
});

describe("removeImage", () => {
  it("bỏ đúng ảnh, giữ phần còn lại", () => {
    expect(urls(removeImage([img("a"), img("b"), img("c")], 1))).toEqual([
      "a",
      "c",
    ]);
  });
  it("chỉ số sai thì giữ nguyên", () => {
    expect(removeImage([img("a")], 5)).toHaveLength(1);
  });
});

describe("setImageAlt", () => {
  it("đặt mô tả, giữ cropVariants", () => {
    const l = [img("a", { cropVariants: { "1:1": "u" } })];
    const r = setImageAlt(l, 0, "Dàn lạnh");
    expect(r[0].alt).toBe("Dàn lạnh");
    expect(r[0].cropVariants).toEqual({ "1:1": "u" });
  });
  it("giữ nguyên dấu cách khi đang gõ (không cắt từng phím)", () => {
    expect(setImageAlt([img("a")], 0, "Dàn lạnh ")[0].alt).toBe("Dàn lạnh ");
  });
  it("để trống thì bỏ alt", () => {
    expect(
      setImageAlt([img("a", { alt: "x" })], 0, "  ")[0].alt,
    ).toBeUndefined();
  });
});

describe("addImages", () => {
  it("thêm vào cuối", () => {
    expect(urls(addImages([img("a")], [img("b")]).images)).toEqual(["a", "b"]);
  });
  it("cắt ở MAX_IMAGES và báo số ảnh bị bỏ", () => {
    const cur = Array.from({ length: MAX_IMAGES - 1 }, (_, i) => img(`c${i}`));
    const r = addImages(cur, [img("n1"), img("n2"), img("n3")]);
    expect(r.images).toHaveLength(MAX_IMAGES);
    expect(r.dropped).toBe(2);
  });
  it("không thêm ảnh trùng url", () => {
    const r = addImages([img("a")], [img("a"), img("b")]);
    expect(urls(r.images)).toEqual(["a", "b"]);
  });
});

describe("checkImageFile", () => {
  const f = (type: string, size: number) =>
    ({ name: "a.png", type, size }) as File;
  it("nhận ảnh hợp lệ", () => {
    expect(checkImageFile(f("image/png", 1000))).toBeNull();
  });
  it("từ chối file không phải ảnh", () => {
    expect(checkImageFile(f("application/pdf", 1000))).toMatch(
      /không phải ảnh/,
    );
  });
  it("từ chối ảnh quá lớn", () => {
    expect(checkImageFile(f("image/jpeg", 30 * 1024 * 1024))).toMatch(
      /quá lớn/,
    );
  });
});

describe("normalizeImages (trước khi Lưu)", () => {
  it("cắt khoảng trắng đầu/cuối alt và bỏ alt rỗng", () => {
    const r = normalizeImages([
      img("a", { alt: "  Dàn lạnh  " }),
      img("b", { alt: "   " }),
    ]);
    expect(r[0].alt).toBe("Dàn lạnh");
    expect(r[1].alt).toBeUndefined();
  });
});
