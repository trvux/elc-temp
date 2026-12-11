import { moveImage, removeImage } from "./productImages";

/** Điểm nổi bật hiện thành vài gạch đầu dòng ngắn: nhiều quá thì loãng. */
export const MAX_HIGHLIGHTS = 8;
export const HIGHLIGHT_MAX_LEN = 120;

/** Làm sạch trước khi Lưu: cắt khoảng trắng, bỏ dòng trống và trùng, cắt dòng dài, tối đa MAX_HIGHLIGHTS. */
export function cleanHighlights(list: readonly string[] | null | undefined): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list ?? []) {
    const text = raw.trim().slice(0, HIGHLIGHT_MAX_LEN).trim();
    const key = text.toLocaleLowerCase("vi");
    if (!text || seen.has(key)) continue;
    seen.add(key);
    out.push(text);
    if (out.length >= MAX_HIGHLIGHTS) break;
  }
  return out;
}

/** Khi đang gõ giữ nguyên chữ (kể cả dấu cách cuối); chỉ cắt khi Lưu. */
export function setHighlight(list: string[], index: number, text: string): string[] {
  return list.map((t, i) => (i === index ? text : t));
}

export function addHighlight(list: string[]): string[] {
  return list.length >= MAX_HIGHLIGHTS ? list : [...list, ""];
}

export const removeHighlight = (list: string[], index: number): string[] => removeImage(list, index);
export const moveHighlight = (list: string[], from: number, to: number): string[] => moveImage(list, from, to);

type DocNode = { type?: string; text?: string; content?: DocNode[] };

/** Mô tả rỗng: không có chữ, ảnh, bảng hay đường kẻ. Dùng để báo "chưa có mô tả" cho nhân viên. */
export function isDocEmpty(doc: unknown): boolean {
  if (!doc || typeof doc !== "object") return true;
  const walk = (n: DocNode): boolean => {
    if (n.type === "image" || n.type === "table" || n.type === "horizontalRule") return true;
    if (typeof n.text === "string" && n.text.trim() !== "") return true;
    return (n.content ?? []).some(walk);
  };
  return !walk(doc as DocNode);
}
