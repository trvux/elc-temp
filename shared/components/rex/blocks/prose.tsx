// Thân bài rich-text (giao diện mới): bản Rex của PreviewContent. Chạy ở server, dựng HTML từ JSON tiptap rồi bọc trong lớp `.rex-prose` (shared/styles/rex.css).
// Khác bản cũ: không dùng lớp typeset, không bọc xem trước liên kết khi rê chuột (tính năng của giao diện cũ).
// Kiểu thân bài nằm hết trong `.rex-prose` (bảng cuộn trong khung, ảnh max-width 100%, code cuộn ngang, iframe giữ tỉ lệ).
import { generateHTML } from "@tiptap/html/server";

import { getTiptapExtensionsForRender, normalizeTiptapJson } from "@/shared/lib/tiptap-render";
import { enhanceTiptapHtml } from "@/shared/lib/tiptap-html";
import { cn } from "@/shared/lib/utils";

// Ảnh trong thân bài thiếu alt thì lấy tên trang (nội dung cũ chưa có alt).
// Mỗi bảng cần caption (ui-stability.md): lấy tên vùng cuộn (đã đặt theo tiêu đề đứng trên bảng), ẩn bằng sr-only vì tiêu đề đã hiện sẵn.
function addTableCaptions(html: string): string {
  return html.replace(/(<section\b[^>]*\saria-label="([^"]*)"[^>]*>\s*<table\b[^>]*>)(?!\s*<caption)/g, (_m, open: string, label: string) => `${open}<caption class="sr-only">${label}</caption>`);
}

function fillMissingImageAlt(node: Record<string, unknown>, fallbackAlt: string): Record<string, unknown> {
  const attrs = node.attrs as Record<string, unknown> | undefined;
  const content = Array.isArray(node.content)
    ? (node.content as Array<Record<string, unknown>>).map((c) => fillMissingImageAlt(c, fallbackAlt))
    : undefined;
  if (node.type === "image" && !(attrs?.alt && String(attrs.alt).trim())) {
    return { ...node, attrs: { ...attrs, alt: fallbackAlt }, ...(content !== undefined ? { content } : {}) };
  }
  return content !== undefined ? { ...node, content } : node;
}

export function Prose({ content, className, fallbackAlt }: { content: unknown; className?: string; fallbackAlt?: string }) {
  if (!content) return null;
  let html = "";
  try {
    if (typeof content === "string") {
      html = content;
    } else if (typeof content === "object" && (content as Record<string, unknown>).type === "doc") {
      let doc = normalizeTiptapJson(content) as Record<string, unknown>;
      if (fallbackAlt) doc = fillMissingImageAlt(doc, fallbackAlt);
      html = generateHTML(doc as Parameters<typeof generateHTML>[0], getTiptapExtensionsForRender());
    } else {
      return null;
    }
  } catch (error) {
    console.error("Không dựng được thân bài:", error);
    return null;
  }
  return <div className={cn("rex-prose", className)} dangerouslySetInnerHTML={{ __html: addTableCaptions(enhanceTiptapHtml(html)) }} />;
}
