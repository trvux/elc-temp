import { describe, expect, it } from "vitest";

import {
  ANSWER_MAX,
  QUESTION_MAX,
  faqIssue,
  isFaqDirty,
  nextOrderIndex,
  swapOrder,
} from "../faqEditing";

const faq = (id: string, orderIndex: number) => ({ id, orderIndex });

describe("faqIssue", () => {
  it("cần cả câu hỏi và câu trả lời (bỏ khoảng trắng)", () => {
    expect(faqIssue({ question: "  ", answer: "x" })).toMatch(/câu hỏi/i);
    expect(faqIssue({ question: "x", answer: " \n " })).toMatch(/câu trả lời/i);
    expect(faqIssue({ question: "Hỏi?", answer: "Đáp." })).toBeNull();
  });
  it("chặn quá dài", () => {
    expect(
      faqIssue({ question: "a".repeat(QUESTION_MAX + 1), answer: "x" }),
    ).toMatch(/quá/);
    expect(
      faqIssue({ question: "x", answer: "a".repeat(ANSWER_MAX + 1) }),
    ).toMatch(/quá/);
    expect(
      faqIssue({
        question: "a".repeat(QUESTION_MAX),
        answer: "a".repeat(ANSWER_MAX),
      }),
    ).toBeNull();
  });
});

describe("isFaqDirty", () => {
  const saved = { question: "Hỏi?", answer: "Đáp.", isPublished: true };
  it("giống bản đã lưu (kể cả khác khoảng trắng hai đầu) thì không dirty", () => {
    expect(
      isFaqDirty(
        { question: " Hỏi? ", answer: "Đáp.\n", isPublished: true },
        saved,
      ),
    ).toBe(false);
  });
  it("khác nội dung hoặc trạng thái hiện thì dirty", () => {
    expect(isFaqDirty({ ...saved, answer: "Khác" }, saved)).toBe(true);
    expect(isFaqDirty({ ...saved, isPublished: false }, saved)).toBe(true);
  });
});

describe("nextOrderIndex", () => {
  it("rỗng thì 0, có thì lớn nhất + 1 (không dùng độ dài vì thứ tự có thể thưa)", () => {
    expect(nextOrderIndex([])).toBe(0);
    expect(nextOrderIndex([faq("a", 0), faq("b", 5)])).toBe(6);
  });
});

describe("swapOrder", () => {
  const list = [faq("a", 0), faq("b", 1), faq("c", 2)];
  it("đổi chỗ hai mục kề nhau bằng cách trao order_index", () => {
    expect(swapOrder(list, 1, -1)).toEqual([
      { id: "b", orderIndex: 0 },
      { id: "a", orderIndex: 1 },
    ]);
    expect(swapOrder(list, 1, 1)).toEqual([
      { id: "b", orderIndex: 2 },
      { id: "c", orderIndex: 1 },
    ]);
  });
  it("hai mục trùng order_index vẫn đổi được (dữ liệu cũ toàn 0)", () => {
    const same = [faq("a", 0), faq("b", 0), faq("c", 0)];
    const r = swapOrder(same, 2, -1)!;
    const idx = Object.fromEntries(r.map((u) => [u.id, u.orderIndex]));
    expect(idx.c).toBeLessThan(idx.b);
  });
  it("ra ngoài biên thì không làm gì", () => {
    expect(swapOrder(list, 0, -1)).toBeNull();
    expect(swapOrder(list, 2, 1)).toBeNull();
  });
});
