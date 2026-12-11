"use client";

import { SparklesIcon } from "lucide-react";
import { Controller, useWatch, type UseFormReturn } from "react-hook-form";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button } from "@/shared/components/rex/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Textarea } from "@/shared/components/rex/ui/textarea";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { cn } from "@/shared/lib/utils";

import {
  SEO_DESC_MAX,
  SEO_TITLE_MAX,
  lengthState,
  seoPreview,
  suggestDescription,
  type LengthState,
} from "../../application/productSeo";
import type { ProductFormValues } from "../hooks/useProductForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";

const ALIGN_ITEMS = [
  { value: "left", label: "Căn trái" },
  { value: "center", label: "Căn giữa" },
  { value: "right", label: "Căn phải" },
];

/** Bộ đếm ký tự: chữ + màu theo mức (gần giới hạn: đậm hơn, vượt: màu cảnh báo). Đọc được không cần màu nhờ chữ "vượt". */
function Counter({ text, max }: { text: string; max: number }) {
  const state: LengthState = lengthState(text, max);
  const n = text.normalize("NFC").length;
  return (
    <span
      className={cn(
        "text-xs tabular-nums",
        state === "ok" && "text-muted-foreground",
        state === "near" && "text-foreground",
        state === "over" && "text-destructive",
      )}
    >
      {n}/{max}
      {state === "over" && ` (vượt ${n - max})`}
    </span>
  );
}

/**
 * Nhóm "SEO": tiêu đề và mô tả hiện trên Google, có bộ đếm theo luật đã chốt (70 và 160 ký tự) và bản xem trước.
 * Để trống thì trang công khai dùng tên sản phẩm và đoạn đầu của mô tả, nên bản xem trước cũng làm đúng như vậy.
 * Đường dẫn chỉ đọc: đổi đường dẫn phải kèm chuyển hướng (bảng `urls`), không sửa ở đây.
 * Kèm "Căn tiêu đề" của trang chi tiết (name_align).
 */
export function ProductSeoPane({
  form,
}: {
  form: UseFormReturn<ProductFormValues>;
}) {
  const { control, setValue } = form;
  const mobile = useIsMobile();
  const [name, slug, description, metaTitle, metaDescription] = useWatch({
    control,
    name: ["name", "slug", "description", "metaTitle", "metaDescription"],
  });
  const preview = seoPreview({
    name: name ?? "",
    slug: slug ?? "",
    description,
    metaTitle,
    metaDescription,
  });
  const suggestion = suggestDescription(description);

  return (
    <div id="seo" className="scroll-mt-3">
      <Pane
        title="SEO"
        description="Cách sản phẩm hiện trên Google và khi chia sẻ link. Để trống thì dùng tên sản phẩm và đoạn đầu của mô tả."
      >
        <div className="flex flex-col gap-5">
          <Controller
            control={control}
            name="metaTitle"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <div className="flex items-baseline justify-between gap-2">
                  <FieldLabel htmlFor="seo-tieu-de" className={LABEL}>
                    Tiêu đề SEO
                  </FieldLabel>
                  <Counter text={field.value ?? ""} max={SEO_TITLE_MAX} />
                </div>
                <Input
                  id="seo-tieu-de"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  placeholder={name || "Tên sản phẩm"}
                  aria-invalid={fieldState.invalid || undefined}
                  className={FOCUS}
                />
                {fieldState.error && (
                  <FieldError>{fieldState.error.message}</FieldError>
                )}
              </Field>
            )}
          />

          <Controller
            control={control}
            name="metaDescription"
            render={({ field, fieldState }) => (
              <Field data-invalid={fieldState.invalid || undefined}>
                <div className="flex items-baseline justify-between gap-2">
                  <FieldLabel htmlFor="seo-mo-ta" className={LABEL}>
                    Mô tả SEO
                  </FieldLabel>
                  <Counter text={field.value ?? ""} max={SEO_DESC_MAX} />
                </div>
                <Textarea
                  id="seo-mo-ta"
                  name={field.name}
                  ref={field.ref}
                  onBlur={field.onBlur}
                  value={field.value ?? ""}
                  onChange={field.onChange}
                  rows={3}
                  aria-invalid={fieldState.invalid || undefined}
                  className={FOCUS}
                />
                {fieldState.error ? (
                  <FieldError>{fieldState.error.message}</FieldError>
                ) : (
                  <FieldDescription>
                    Nên 120 đến {SEO_DESC_MAX} ký tự: nói rõ loại máy, công
                    suất, điểm mạnh.
                  </FieldDescription>
                )}
                {suggestion && (field.value ?? "").trim() !== suggestion && (
                  <div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setValue("metaDescription", suggestion, {
                          shouldDirty: true,
                          shouldValidate: true,
                        })
                      }
                      className={FOCUS}
                    >
                      <SparklesIcon aria-hidden />
                      Lấy từ đầu bài mô tả
                    </Button>
                  </div>
                )}
              </Field>
            )}
          />

          <figure
            className="flex flex-col gap-1 rounded-lg bg-muted p-4"
            aria-label="Xem trước trên Google"
          >
            <figcaption className="text-xs text-muted-foreground">
              Xem trước trên Google
            </figcaption>
            <p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
              dienmayelc.com.vn{preview.path}
            </p>
            <p className="line-clamp-2 text-base text-foreground">
              {preview.title || "Chưa có tiêu đề"}
            </p>
            <p className="line-clamp-3 text-sm text-muted-foreground">
              {preview.description ||
                "Chưa có mô tả: Google sẽ tự chọn một đoạn trong trang."}
            </p>
            <p className="text-xs text-muted-foreground">
              {preview.titleSource === "name" &&
                "Tiêu đề lấy từ tên sản phẩm. "}
              {preview.descriptionSource === "excerpt" &&
                "Mô tả lấy từ đầu bài mô tả."}
            </p>
          </figure>

          <Controller
            control={control}
            name="nameAlign"
            render={({ field }) => (
              <Field>
                <FieldLabel htmlFor="can-tieu-de" className={LABEL}>
                  Căn tiêu đề trên trang chi tiết
                </FieldLabel>
                <FilterSelect
                  id="can-tieu-de"
                  label="Căn tiêu đề"
                  items={ALIGN_ITEMS}
                  value={field.value}
                  onChange={field.onChange}
                  mobile={mobile}
                  className={cn("@xl:w-full", FOCUS)}
                />
              </Field>
            )}
          />
        </div>
      </Pane>
    </div>
  );
}
