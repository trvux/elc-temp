"use client";

import { ExternalLinkIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { CharCounter } from "@/shared/components/rex/patterns/char-counter";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { RichTextField } from "@/shared/components/rex/patterns/rich-text-field";
import { Button, buttonVariants } from "@/shared/components/rex/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Textarea } from "@/shared/components/rex/ui/textarea";
import { uploadImageFile } from "@/shared/lib/upload-image";
import { cn } from "@/shared/lib/utils";

import type { CatalogPage, Json } from "../../domain";
import { updateCatalogPageAction } from "../actions";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";

interface Values {
  metaTitle: string;
  metaDescription: string;
  /** Tiptap JSON; để `unknown` vì kiểu `Json` đệ quy làm react-hook-form báo "quá sâu". */
  content: unknown;
}

/**
 * Trang "Tất cả sản phẩm" (khuôn Biểu mẫu chi tiết, chỉ có sửa vì trang là duy nhất): SEO và đoạn giới thiệu đầu trang.
 * Máy tính: cột phải dính (Lưu, xem trên web). Điện thoại: một cột, thanh Lưu dính dưới.
 */
export function CatalogPageEditor({ page }: { page: CatalogPage | null }) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const { control, formState, handleSubmit, reset } = useForm<Values>({
    defaultValues: {
      metaTitle: page?.metaTitle ?? "",
      metaDescription: page?.metaDescription ?? "",
      content: page?.content ?? null,
    },
  });
  const dirty = formState.isDirty;

  const save = handleSubmit((values) =>
    startSaving(async () => {
      const res = await updateCatalogPageAction({
        // Tiptap JSON qua Server Action phải là giá trị phẳng (xem useProductForm.ts).
        content: values.content ? (JSON.parse(JSON.stringify(values.content)) as Json) : null,
        metaTitle: values.metaTitle.trim() || null,
        metaDescription: values.metaDescription.trim() || null,
      });
      if (res.error) return void toast.error(res.error);
      toast.success("Đã lưu trang Tất cả sản phẩm.");
      router.refresh();
    }),
  );

  const note = dirty ? "Có thay đổi chưa lưu. Lưu là lên website ngay." : "Chưa có thay đổi.";

  const saveButtons = (
    <>
      <Button
        variant="secondary"
        onClick={() => reset()}
        disabled={!dirty || saving}
        className={cn("flex-1 lg:flex-none", FOCUS)}
      >
        Bỏ thay đổi
      </Button>
      <Button onClick={save} disabled={!dirty || saving} className={cn("flex-1", FOCUS)}>
        {saving ? "Đang lưu…" : "Lưu thay đổi"}
      </Button>
    </>
  );

  return (
    <>
      <div className="flex flex-col gap-1 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Tất cả sản phẩm</h1>
        <p className="max-w-prose text-sm text-muted-foreground">
          Đoạn giới thiệu và SEO của trang liệt kê toàn bộ sản phẩm. Chỉ có một trang này.
        </p>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5 lg:flex-row lg:items-start">
        <form onSubmit={save} noValidate className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Pane title="SEO" description="Cách trang hiện trên Google. Để trống thì dùng tiêu đề mặc định.">
            <FieldGroup className="gap-5">
              {(
                [
                  { name: "metaTitle", id: "seo-tieu-de", label: "Tiêu đề SEO", max: 70, As: Input },
                  { name: "metaDescription", id: "seo-mo-ta", label: "Mô tả SEO", max: 160, As: Textarea },
                ] as const
              ).map(({ name, id, label, max, As }) => (
                <Controller
                  key={name}
                  control={control}
                  name={name}
                  render={({ field }) => (
                    <Field>
                      <div className="flex items-baseline justify-between gap-2">
                        <FieldLabel htmlFor={id} className={LABEL}>
                          {label}
                        </FieldLabel>
                        <CharCounter text={field.value} max={max} />
                      </div>
                      <As
                        id={id}
                        {...field}
                        placeholder={
                          name === "metaTitle"
                            ? "Ví dụ: Tất cả sản phẩm - Điện máy ELC"
                            : "Mô tả ngắn hiện dưới tiêu đề trên Google…"
                        }
                        className={FOCUS}
                      />
                    </Field>
                  )}
                />
              ))}
            </FieldGroup>
          </Pane>

          <Pane
            title="Giới thiệu"
            description="Hiện ở đầu trang Tất cả sản phẩm, phía trên danh sách danh mục."
          >
            <Controller
              control={control}
              name="content"
              render={({ field }) => (
                <RichTextField
                  label="Đoạn giới thiệu"
                  value={field.value}
                  onChange={field.onChange}
                  uploadImage={(file) => uploadImageFile(file, "products", file.name)}
                  placeholder="Giới thiệu tổng quan về toàn bộ sản phẩm…"
                />
              )}
            />
          </Pane>
        </form>

        <aside className="flex shrink-0 flex-col gap-1.5 lg:sticky lg:top-3 lg:w-72">
          <div className="hidden flex-col gap-4 rounded-xl bg-card p-6 lg:flex">
            {/* Giữ sẵn 3 dòng (câu dài nhất) để nút Lưu không nhảy khi vừa sửa. */}
            <p className="min-h-15 text-sm text-muted-foreground" aria-live="polite">
              {note}
            </p>
            <div className="flex gap-2">{saveButtons}</div>
          </div>
          <div className="flex flex-col gap-2 rounded-xl bg-card p-6">
            <a
              href="/san-pham"
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "secondary" }), "w-full", FOCUS)}
            >
              <ExternalLinkIcon aria-hidden />
              Xem trên website
            </a>
          </div>
        </aside>
      </div>

      {/* Điện thoại: thanh Lưu dính dưới, luôn ở đó (không nhảy bố cục khi vừa sửa). */}
      <div className="sticky bottom-0 z-10 -mx-1.5 -mb-1.5 flex flex-col gap-2 bg-background p-3 lg:hidden">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {note}
        </p>
        <div className="flex gap-2">{saveButtons}</div>
      </div>
    </>
  );
}
