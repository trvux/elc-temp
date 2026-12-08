// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { getSchema } from "@tiptap/core";
import { describe, expect, it } from "vitest";

import { getEditorExtensions } from "../tiptap-editor";
import { normalizeTiptapJson } from "../tiptap-render";

type N = { type?: string; text?: string; attrs?: Record<string, unknown>; marks?: { type: string; attrs?: Record<string, unknown> }[]; content?: N[] };

// Chữ ký ngữ nghĩa: loại nút, chữ, dấu (marks) và vài thuộc tính quan trọng; bỏ qua thuộc tính mặc định được thêm vào.
// ProseMirror gộp các đoạn chữ liền kề có cùng dấu thành một: coi là giống nhau.
function mergeText(nodes: N[]): N[] {
  const out: N[] = [];
  for (const n of nodes) {
    const prev = out[out.length - 1];
    const same = prev && prev.type === "text" && n.type === "text" && JSON.stringify(prev.marks ?? []) === JSON.stringify(n.marks ?? []);
    if (same) out[out.length - 1] = { ...prev, text: (prev.text ?? "") + (n.text ?? "") };
    else out.push(n);
  }
  return out;
}

function sig(n: N): unknown {
  const keep: Record<string, unknown> = {};
  for (const k of ["src", "alt", "title", "href", "level", "colspan", "rowspan"]) {
    const v = n.attrs?.[k];
    if (v !== undefined && v !== null && !(k === "colspan" && v === 1) && !(k === "rowspan" && v === 1)) keep[k] = v;
  }
  return [n.type, n.text, (n.marks ?? []).map((m) => [m.type, m.attrs?.href ?? null]), keep, mergeText(n.content ?? []).map(sig)];
}

describe("trình soạn thảo giữ nguyên mô tả sản phẩm (round-trip qua schema)", () => {
  const file = process.env.DESC_FILE;
  it.skipIf(!file)("196 mô tả thật không mất nội dung", () => {
    const rows = JSON.parse(readFileSync(file!, "utf8")) as { id: string; d: N }[];
    const schema = getSchema(getEditorExtensions());
    const bad: string[] = [];
    for (const { id, d } of rows) {
      const doc = normalizeTiptapJson(d) as N;
      try {
        const node = schema.nodeFromJSON(doc);
        node.check();
        if (JSON.stringify(sig(node.toJSON() as N)) !== JSON.stringify(sig(doc))) bad.push(id);
      } catch {
        bad.push(id);
      }
    }
    expect(bad).toEqual([]);
  });

  it("tài liệu tổng hợp đủ loại nút giữ nguyên", () => {
    const doc: N = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Tiêu đề" }] },
        { type: "paragraph", content: [{ type: "text", text: "Đậm", marks: [{ type: "bold" }] }, { type: "text", text: " link", marks: [{ type: "link", attrs: { href: "https://x.vn" } }] }] },
        { type: "bulletList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "ý 1" }] }] }] },
        { type: "orderedList", content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "bước 1" }] }] }] },
        { type: "blockquote", content: [{ type: "paragraph", content: [{ type: "text", text: "trích" }] }] },
        { type: "image", attrs: { src: "https://x/a.webp", alt: "a", title: "chú thích" } },
        { type: "table", content: [{ type: "tableRow", content: [{ type: "tableHeader", content: [{ type: "paragraph", content: [{ type: "text", text: "H" }] }] }] }, { type: "tableRow", content: [{ type: "tableCell", content: [{ type: "paragraph", content: [{ type: "text", text: "c" }] }] }] }] },
      ],
    };
    const schema = getSchema(getEditorExtensions());
    const node = schema.nodeFromJSON(doc);
    node.check();
    expect(JSON.stringify(sig(node.toJSON() as N))).toBe(JSON.stringify(sig(doc)));
  });
});
