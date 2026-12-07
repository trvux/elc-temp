// Vùng nội dung rich-text (từ DB / tiptap): bảng, ảnh, code, iframe không được phá khung. Kiểu nằm ở .prose-elc trong tokens.
import type { ReactNode } from "react"

export function Prose({ children }: { children: ReactNode }) {
  return <div className="prose-elc">{children}</div>
}
