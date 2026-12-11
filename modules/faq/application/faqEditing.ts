/** Giới hạn ở giao diện (Go chỉ bắt buộc không rỗng). Dữ liệu thật: hỏi dài nhất 105, đáp dài nhất 423 ký tự. */
export const QUESTION_MAX = 200;
export const ANSWER_MAX = 1000;

type Draft = { question: string; answer: string };

/** Lý do chưa lưu được một câu hỏi, hoặc null nếu hợp lệ. */
export function faqIssue({ question, answer }: Draft): string | null {
  if (!question.trim()) return "Nhập câu hỏi";
  if (!answer.trim()) return "Nhập câu trả lời";
  if (question.length > QUESTION_MAX)
    return `Câu hỏi quá ${QUESTION_MAX} ký tự`;
  if (answer.length > ANSWER_MAX) return `Câu trả lời quá ${ANSWER_MAX} ký tự`;
  return null;
}

type Editable = Draft & { isPublished: boolean };

/** Khác bản đã lưu hay không; bỏ khoảng trắng hai đầu vì lúc lưu cũng cắt như vậy. */
export function isFaqDirty(draft: Editable, saved: Editable): boolean {
  return (
    draft.question.trim() !== saved.question.trim() ||
    draft.answer.trim() !== saved.answer.trim() ||
    draft.isPublished !== saved.isPublished
  );
}

type Ordered = { id: string; orderIndex: number };

/** Thứ tự cho câu hỏi mới: sau mọi câu đang có (thứ tự có thể thưa nên không dùng độ dài). */
export function nextOrderIndex(list: Ordered[]): number {
  return list.length === 0 ? 0 : Math.max(...list.map((f) => f.orderIndex)) + 1;
}

/**
 * Đổi chỗ mục `index` với mục kề (`dir` -1 lên, 1 xuống). Trả về các cập nhật order_index cần gửi, hoặc null nếu ra ngoài biên.
 * Hai mục khác thứ tự thì chỉ trao giá trị cho nhau. Nếu trùng (dữ liệu cũ), đánh lại số theo vị trí cho cả danh sách để thứ tự rõ ràng.
 */
export function swapOrder(
  list: Ordered[],
  index: number,
  dir: -1 | 1,
): Ordered[] | null {
  const j = index + dir;
  if (j < 0 || j >= list.length) return null;
  const a = list[index];
  const b = list[j];
  if (a.orderIndex !== b.orderIndex) {
    return [
      { id: a.id, orderIndex: b.orderIndex },
      { id: b.id, orderIndex: a.orderIndex },
    ];
  }
  const next = list.map((f, i) => ({ id: f.id, orderIndex: i }));
  next[index].orderIndex = j;
  next[j].orderIndex = index;
  return next;
}
