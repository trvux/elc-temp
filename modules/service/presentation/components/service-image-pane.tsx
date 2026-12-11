"use client";

import { ImagePlusIcon, Trash2Icon } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Controller, type Control } from "react-hook-form";
import { toast } from "sonner";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button } from "@/shared/components/rex/ui/button";
import { Field, FieldError, FieldLabel } from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { convertToWebP } from "@/shared/lib/image";
import { uploadImageFile } from "@/shared/lib/upload-image";

import type { ServiceFormValues } from "../hooks/useServiceForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";
const MAX_SIDE = 2000;

/**
 * Nhóm "Ảnh đại diện": một ảnh (thu nhỏ + đổi WebP ở trình duyệt) kèm mô tả (alt) và chú thích.
 * Công khai dịch vụ thì alt và chú thích bắt buộc (schema của form kiểm).
 */
export function ServiceImagePane({ control }: { control: Control<ServiceFormValues> }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  return (
    <Pane title="Ảnh đại diện" description="Hiện ở thẻ dịch vụ, đầu trang dịch vụ và khi chia sẻ link.">
      <Controller
        control={control}
        name="images"
        render={({ field, fieldState }) => {
          const current = field.value?.[0];
          const set = (patch: Partial<NonNullable<typeof current>>) =>
            field.onChange([{ ...current, ...patch }]);

          async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setUploading(true);
            try {
              const webp = await convertToWebP(file, 0.85, MAX_SIDE);
              const url = await uploadImageFile(webp, "services", webp.name);
              // Ảnh mới thay ảnh cũ nhưng giữ alt/chú thích đang có để khỏi gõ lại.
              set({ url });
            } catch {
              toast.error(`${file.name}: không tải lên được`);
            } finally {
              setUploading(false);
            }
          }

          return (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex aspect-4/3 w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                  {current?.url ? (
                    <Image
                      src={current.url}
                      alt=""
                      width={160}
                      height={120}
                      sizes="160px"
                      className="size-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-muted-foreground">Chưa có</span>
                  )}
                </span>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  tabIndex={-1}
                  aria-label="Chọn ảnh đại diện dịch vụ"
                  onChange={onPick}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={uploading}
                  onClick={() => inputRef.current?.click()}
                  className={FOCUS}
                >
                  {uploading ? <Spinner /> : <ImagePlusIcon aria-hidden />}
                  {uploading ? "Đang tải…" : current?.url ? "Đổi ảnh" : "Tải ảnh"}
                </Button>
                {current?.url && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => field.onChange([])}
                    className={FOCUS}
                  >
                    <Trash2Icon aria-hidden />
                    Bỏ
                  </Button>
                )}
              </div>
              {current?.url && (
                <>
                  <Field>
                    <FieldLabel htmlFor="anh-alt" className={LABEL}>
                      Mô tả ảnh (alt)
                    </FieldLabel>
                    <Input
                      id="anh-alt"
                      value={current.alt ?? ""}
                      maxLength={160}
                      placeholder="Ví dụ: Thợ ELC vệ sinh dàn lạnh treo tường"
                      onChange={(e) => set({ alt: e.target.value })}
                      className={FOCUS}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="anh-chu-thich" className={LABEL}>
                      Chú thích (caption)
                    </FieldLabel>
                    <Input
                      id="anh-chu-thich"
                      value={current.caption ?? ""}
                      maxLength={200}
                      placeholder="Hiện dưới ảnh trên trang dịch vụ"
                      onChange={(e) => set({ caption: e.target.value })}
                      className={FOCUS}
                    />
                  </Field>
                </>
              )}
              {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
            </div>
          );
        }}
      />
    </Pane>
  );
}
