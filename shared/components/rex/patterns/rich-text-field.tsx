"use client";

import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import {
  BoldIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  QuoteIcon,
  Redo2Icon,
  TableIcon,
  Undo2Icon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/shared/components/rex/ui/button";
import { Input } from "@/shared/components/rex/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/components/rex/ui/popover";
import { Toggle } from "@/shared/components/rex/ui/toggle";
import { convertToWebP } from "@/shared/lib/image";
import { cleanPastedHtml } from "@/shared/lib/clean-pasted-html";
import { getEditorExtensions } from "@/shared/lib/tiptap-editor";
import { normalizeTiptapJson } from "@/shared/lib/tiptap-render";
import { cn } from "@/shared/lib/utils";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const MAX_SOURCE_BYTES = 25 * 1024 * 1024;
/** Ảnh trong bài: cạnh dài tối đa; rộng hơn cột nội dung cũng không thêm nét. */
const MAX_SIDE = 1600;

type Content = import("@tiptap/react").Content;

/**
 * Ô soạn nội dung giàu định dạng (Tiptap). Dùng đúng bộ extension của trang công khai nên nội dung hiện y hệt ngoài web.
 * Thanh công cụ: đậm, nghiêng, tiêu đề 2/3, danh sách, trích dẫn, liên kết, ảnh, bảng, hoàn tác. Khi chọn ảnh hoặc đặt con
 * trỏ trong bảng, hàng công cụ riêng hiện ra bên dưới. `value` chỉ nạp lúc đầu và khi form đặt lại từ ngoài (không nhảy con trỏ khi gõ).
 */
export function RichTextField({
  value,
  onChange,
  uploadImage,
  placeholder = "Bắt đầu viết…",
  label,
  className,
}: {
  value: unknown;
  onChange: (doc: unknown) => void;
  uploadImage: (file: File) => Promise<string>;
  placeholder?: string;
  /** Tên cho người dùng đọc màn hình. */
  label: string;
  className?: string;
}) {
  // Chuỗi JSON của nội dung ta phát ra gần nhất: form (react-hook-form) sao chép giá trị nên không so được theo tham chiếu.
  const lastEmitted = useRef<string>(
    JSON.stringify(normalizeTiptapJson(value) ?? null),
  );
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const extensions = useMemo(
    () => [...getEditorExtensions(), Placeholder.configure({ placeholder })],
    [placeholder],
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: (normalizeTiptapJson(value) || undefined) as Content,
    editorProps: {
      // Dán từ Word/web: bỏ màu, cỡ chữ, phông lạ; giữ cấu trúc và đậm/nghiêng/liên kết.
      transformPastedHTML: cleanPastedHtml,
      attributes: {
        class: "rich-text min-h-64 px-4 py-3 text-sm focus:outline-none",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
      },
    },
    onUpdate: ({ editor: e }) => {
      const doc = normalizeTiptapJson(e.getJSON());
      lastEmitted.current = JSON.stringify(doc ?? null);
      onChange(doc);
    },
  });

  // Form đặt lại từ ngoài (Bỏ thay đổi): nạp lại nội dung, không phát sự kiện cập nhật.
  useEffect(() => {
    if (!editor) return;
    const incoming = JSON.stringify(normalizeTiptapJson(value) ?? null);
    if (incoming === lastEmitted.current) return;
    lastEmitted.current = incoming;
    editor.commands.setContent((normalizeTiptapJson(value) || "") as Content, {
      emitUpdate: false,
    });
  }, [editor, value]);

  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: !!e?.isActive("bold"),
      italic: !!e?.isActive("italic"),
      h2: !!e?.isActive("heading", { level: 2 }),
      h3: !!e?.isActive("heading", { level: 3 }),
      bullet: !!e?.isActive("bulletList"),
      ordered: !!e?.isActive("orderedList"),
      quote: !!e?.isActive("blockquote"),
      link: !!e?.isActive("link"),
      href: (e?.getAttributes("link").href as string | undefined) ?? "",
      image: !!e?.isActive("image"),
      alt: (e?.getAttributes("image").alt as string | undefined) ?? "",
      caption: (e?.getAttributes("image").title as string | undefined) ?? "",
      table: !!e?.isActive("table"),
      canUndo: !!e?.can().undo(),
      canRedo: !!e?.can().redo(),
    }),
  });

  if (!editor || !s) {
    return (
      <div
        className={cn("min-h-64 rounded-lg border border-input", className)}
        aria-busy="true"
      />
    );
  }
  const run = () => editor.chain().focus();

  async function onPickImage(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return void toast.error(`${file.name}: không phải ảnh`);
    if (file.size > MAX_SOURCE_BYTES)
      return void toast.error(`${file.name}: ảnh quá lớn (tối đa 25 MB)`);
    setUploading(true);
    try {
      const webp = await convertToWebP(file, 0.85, MAX_SIDE);
      const src = await uploadImage(webp);
      run().setImage({ src }).run();
    } catch {
      toast.error(`${file.name}: không tải lên được`);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className={cn(
        // Ô soạn nhận focus như mọi ô nhập: viền tím 2px cách 2px quanh cả khung (kể cả thanh công cụ).
        "flex flex-col rounded-lg border border-input bg-background has-[.ProseMirror:focus]:outline-2 has-[.ProseMirror:focus]:outline-offset-2 has-[.ProseMirror:focus]:outline-solid has-[.ProseMirror:focus]:outline-focus",
        className,
      )}
    >
      <div
        role="toolbar"
        aria-label={`Định dạng: ${label}`}
        className="sticky top-14 z-10 flex items-center gap-0.5 overflow-x-auto rounded-t-lg border-b border-input bg-background p-1 md:top-0"
      >
        <Toggle
          size="sm"
          aria-label="In đậm"
          pressed={s.bold}
          onPressedChange={() => run().toggleBold().run()}
          className={FOCUS}
        >
          <BoldIcon aria-hidden />
        </Toggle>
        <Toggle
          size="sm"
          aria-label="In nghiêng"
          pressed={s.italic}
          onPressedChange={() => run().toggleItalic().run()}
          className={FOCUS}
        >
          <ItalicIcon aria-hidden />
        </Toggle>
        <Toggle
          size="sm"
          aria-label="Tiêu đề lớn"
          pressed={s.h2}
          onPressedChange={() => run().toggleHeading({ level: 2 }).run()}
          className={FOCUS}
        >
          H2
        </Toggle>
        <Toggle
          size="sm"
          aria-label="Tiêu đề nhỏ"
          pressed={s.h3}
          onPressedChange={() => run().toggleHeading({ level: 3 }).run()}
          className={FOCUS}
        >
          H3
        </Toggle>
        <Toggle
          size="sm"
          aria-label="Danh sách gạch đầu dòng"
          pressed={s.bullet}
          onPressedChange={() => run().toggleBulletList().run()}
          className={FOCUS}
        >
          <ListIcon aria-hidden />
        </Toggle>
        <Toggle
          size="sm"
          aria-label="Danh sách đánh số"
          pressed={s.ordered}
          onPressedChange={() => run().toggleOrderedList().run()}
          className={FOCUS}
        >
          <ListOrderedIcon aria-hidden />
        </Toggle>
        <Toggle
          size="sm"
          aria-label="Trích dẫn"
          pressed={s.quote}
          onPressedChange={() => run().toggleBlockquote().run()}
          className={FOCUS}
        >
          <QuoteIcon aria-hidden />
        </Toggle>
        <LinkButton
          active={s.link}
          href={s.href}
          onApply={(href) =>
            href
              ? run().extendMarkRange("link").setLink({ href }).run()
              : run().extendMarkRange("link").unsetLink().run()
          }
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Chèn ảnh"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className={FOCUS}
        >
          <ImageIcon aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Chèn bảng 3 × 3"
          onClick={() =>
            run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
          className={FOCUS}
        >
          <TableIcon aria-hidden />
        </Button>
        <span className="mx-1 h-4 w-px shrink-0 bg-border" aria-hidden />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Hoàn tác"
          disabled={!s.canUndo}
          onClick={() => run().undo().run()}
          className={FOCUS}
        >
          <Undo2Icon aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Làm lại"
          disabled={!s.canRedo}
          onClick={() => run().redo().run()}
          className={FOCUS}
        >
          <Redo2Icon aria-hidden />
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          aria-label="Chọn ảnh để chèn"
          onChange={onPickImage}
        />
      </div>

      {s.image && (
        <div className="flex flex-col gap-2 border-b border-input p-2 @sm:flex-row">
          <Input
            aria-label="Mô tả ảnh đang chọn (alt)"
            placeholder="Mô tả ảnh (cho SEO và người đọc màn hình)"
            value={s.alt}
            maxLength={160}
            onChange={(e) =>
              editor
                .chain()
                .updateAttributes("image", { alt: e.target.value })
                .run()
            }
            className={FOCUS}
          />
          <Input
            aria-label="Chú thích dưới ảnh đang chọn"
            placeholder="Chú thích dưới ảnh (không bắt buộc)"
            value={s.caption}
            onChange={(e) =>
              editor
                .chain()
                .updateAttributes("image", { title: e.target.value || null })
                .run()
            }
            className={FOCUS}
          />
        </div>
      )}
      {s.table && (
        <div className="flex flex-wrap items-center gap-1 border-b border-input p-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => run().addRowAfter().run()}
            className={FOCUS}
          >
            Thêm dòng
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => run().addColumnAfter().run()}
            className={FOCUS}
          >
            Thêm cột
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => run().deleteRow().run()}
            className={FOCUS}
          >
            Xoá dòng
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => run().deleteColumn().run()}
            className={FOCUS}
          >
            Xoá cột
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={() => run().deleteTable().run()}
            className={FOCUS}
          >
            Xoá bảng
          </Button>
        </div>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}

function LinkButton({
  active,
  href,
  onApply,
}: {
  active: boolean;
  href: string;
  onApply: (href: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setDraft(href);
        setOpen(next);
      }}
    >
      <PopoverTrigger
        render={
          <Toggle
            size="sm"
            aria-label="Liên kết"
            pressed={active}
            className={FOCUS}
          >
            <LinkIcon aria-hidden />
          </Toggle>
        }
      />
      <PopoverContent className="flex w-72 flex-col gap-2">
        <Input
          aria-label="Địa chỉ liên kết"
          placeholder="https://… hoặc /san-pham/…"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onApply(draft.trim());
              setOpen(false);
            }
          }}
          className={FOCUS}
        />
        <div className="flex justify-end gap-1">
          {active && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onApply("");
                setOpen(false);
              }}
              className={FOCUS}
            >
              Gỡ liên kết
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => {
              onApply(draft.trim());
              setOpen(false);
            }}
            className={FOCUS}
          >
            Áp dụng
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
