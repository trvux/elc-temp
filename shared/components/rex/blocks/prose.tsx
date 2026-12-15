// Thân bài rich-text (giao diện mới): bản Rex của PreviewContent. Chạy ở server, dựng HTML từ JSON tiptap rồi bọc trong khung `.rich-text` của Rex.
// Khác bản cũ: không dùng lớp typeset, không bọc xem trước liên kết khi rê chuột (tính năng của giao diện cũ).
// Quy tắc design-system/rules/ui-stability.md: bảng cuộn trong khối, ảnh max-width 100%, code cuộn ngang, iframe giữ tỉ lệ.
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

const FRAME = [
  "min-w-0 max-w-3xl text-base leading-relaxed break-words",
  "[&>*+*]:mt-4",
  "[&_h2]:mt-10 [&_h2]:text-2xl [&_h2]:leading-tight [&_h2]:tracking-tight [&_h2]:text-balance",
  "[&_h3]:mt-8 [&_h3]:text-lg [&_h3]:font-medium [&_h3]:text-balance",
  "[&_.table-wrapper]:max-w-full [&_.table-wrapper]:overflow-x-auto [&_.table-wrapper]:overscroll-x-contain [&_.table-wrapper]:rounded-md [&_.table-wrapper]:focus-visible:outline-2 [&_.table-wrapper]:focus-visible:outline-ring",
  "[&_table]:w-full [&_table]:text-sm [&_th]:p-2 [&_td]:p-2 [&_td]:align-top [&_th]:text-left",
  "[&_th]:whitespace-nowrap [&_th]:font-normal [&_th]:text-muted-foreground",
  "[&_img]:max-w-full [&_img]:h-auto",
  "[&_iframe]:aspect-video [&_iframe]:h-auto [&_iframe]:w-full [&_iframe]:rounded-md [&_iframe]:border-0",
  "[&_pre]:overflow-x-auto [&_pre]:overscroll-x-contain [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-4",
  "[&_code]:font-mono [&_code]:text-sm",
].join(" ");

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
  return <div className={cn("rich-text", FRAME, className)} dangerouslySetInnerHTML={{ __html: addTableCaptions(enhanceTiptapHtml(html)) }} />;
}
