import { excerptFromRichText } from "@/shared/lib/rich-text";

/** Luật đã chốt (khớp `createProductSchema` và cách Google cắt đoạn hiển thị). */
export const SEO_TITLE_MAX = 70;
export const SEO_DESC_MAX = 160;

export type LengthState = "ok" | "near" | "over";

/** Trạng thái độ dài để tô màu bộ đếm: từ 90% giới hạn là gần, quá giới hạn là vượt. Đếm theo ký tự hiển thị (NFC). */
export function lengthState(text: string, max: number): LengthState {
  const n = text.normalize("NFC").length;
  if (n > max) return "over";
  return n >= Math.ceil(max * 0.9) ? "near" : "ok";
}

/** Gợi ý mô tả SEO từ đoạn đầu của bài mô tả (cùng hàm trang công khai dùng làm phương án dự phòng). */
export function suggestDescription(description: unknown): string | undefined {
  return excerptFromRichText(description, SEO_DESC_MAX);
}

/** Xem trước đoạn hiển thị trên Google. Rỗng thì dùng đúng phương án dự phòng của trang công khai: tên và đoạn đầu mô tả. */
export function seoPreview(input: {
  name: string;
  slug: string;
  description: unknown;
  metaTitle?: string | null;
  metaDescription?: string | null;
}) {
  const metaTitle = input.metaTitle?.trim() ?? "";
  const metaDescription = input.metaDescription?.trim() ?? "";
  const excerpt = suggestDescription(input.description) ?? "";
  return {
    title: metaTitle || input.name,
    titleSource: metaTitle ? ("seo" as const) : ("name" as const),
    description: metaDescription || excerpt,
    descriptionSource: metaDescription ? ("seo" as const) : excerpt ? ("excerpt" as const) : ("none" as const),
    path: `/san-pham/${input.slug}`,
  };
}
