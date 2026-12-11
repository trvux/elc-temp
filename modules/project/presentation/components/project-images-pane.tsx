"use client";

import { ArrowDownIcon, ArrowUpIcon, ImagePlusIcon, Trash2Icon } from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button } from "@/shared/components/rex/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { NativeSelect, NativeSelectOption } from "@/shared/components/rex/ui/native-select";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { convertToWebP } from "@/shared/lib/image";
import type { ImageAsset } from "@/shared/lib/image-asset";
import { uploadImageFile } from "@/shared/lib/upload-image";

import type { ProjectFormValues } from "../hooks/useProjectForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const MAX_SIDE = 2000;
type Role = "before" | "during" | "after";

/**
 * Nhóm "Ảnh": tải nhiều ảnh (thu nhỏ + đổi WebP ở trình duyệt), ảnh đầu là ảnh đại diện,
 * sắp lại bằng nút lên/xuống, mỗi ảnh có mô tả (alt) và giai đoạn chụp. Bỏ ảnh không xoá file trên kho ảnh.
 */
export function ProjectImagesPane({ form }: { form: UseFormReturn<ProjectFormValues> }) {
  const { control, setValue } = form;
  const images = (useWatch({ control, name: "images" }) ?? []) as ImageAsset[];
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);

  const commit = (next: ImageAsset[]) => setValue("images", next, { shouldDirty: true });
  const patch = (i: number, p: Partial<ImageAsset>) =>
    commit(images.map((img, j) => (j === i ? { ...img, ...p } : img)));
  const move = (from: number, to: number) => {
    const next = [...images];
    const [it] = next.splice(from, 1);
    next.splice(to, 0, it);
    commit(next);
  };

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setBusy((n) => n + files.length);
    const uploaded: ImageAsset[] = [];
    for (const file of files) {
      try {
        const webp = await convertToWebP(file, 0.85, MAX_SIDE);
        uploaded.push({ url: await uploadImageFile(webp, "projects", webp.name) });
      } catch {
        toast.error(`${file.name}: không tải lên được`);
      }
      setBusy((n) => n - 1);
    }
    if (uploaded.length > 0) {
      // Đọc lại danh sách mới nhất: người dùng có thể đã sắp lại ảnh trong lúc tải.
      commit([...((form.getValues("images") ?? []) as ImageAsset[]), ...uploaded]);
      toast.success(`Đã tải ${uploaded.length} ảnh. Bấm Lưu để giữ lại.`);
    }
  }

  return (
    <Pane
      title="Ảnh"
      description="Ảnh đầu tiên là ảnh đại diện, hiện ở danh sách và khi chia sẻ link."
      action={
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy > 0}
          onClick={() => inputRef.current?.click()}
          className={FOCUS}
        >
          {busy > 0 ? <Spinner /> : <ImagePlusIcon aria-hidden />}
          {busy > 0 ? "Đang tải…" : "Thêm ảnh"}
        </Button>
      }
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label="Chọn ảnh dự án"
        onChange={onPick}
      />
      {images.length === 0 ? (
        <FieldDescription>Chưa có ảnh. Dự án không ảnh sẽ hiện khung trống trên website.</FieldDescription>
      ) : (
        <ul className="flex flex-col gap-5">
          {images.map((img, i) => (
            <li key={img.url} className="flex flex-col gap-2">
              <div className="flex items-end gap-3">
                <div className="size-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <Image
                    src={img.url}
                    alt={img.alt ?? ""}
                    width={96}
                    height={96}
                    sizes="96px"
                    className="size-24 object-cover"
                  />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <Field>
                    <FieldLabel
                      htmlFor={`${inputId}-alt-${i}`}
                      className="font-normal text-muted-foreground"
                    >
                      {i === 0 ? "Mô tả ảnh đại diện" : `Mô tả ảnh ${i + 1}`}
                    </FieldLabel>
                    <Input
                      id={`${inputId}-alt-${i}`}
                      value={img.alt ?? ""}
                      maxLength={160}
                      placeholder="Ví dụ: Lắp dàn lạnh giấu trần tại văn phòng"
                      onChange={(e) => patch(i, { alt: e.target.value })}
                      className={FOCUS}
                    />
                  </Field>
                  <NativeSelect
                    aria-label={`Giai đoạn chụp ảnh ${i + 1}`}
                    value={img.role ?? ""}
                    onChange={(e) => patch(i, { role: (e.target.value || undefined) as Role | undefined })}
                    className="w-full rounded-md has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-solid has-[select:focus-visible]:outline-focus"
                  >
                    <NativeSelectOption value="">Giai đoạn: chưa gắn</NativeSelectOption>
                    <NativeSelectOption value="before">Trước thi công</NativeSelectOption>
                    <NativeSelectOption value="during">Đang thi công</NativeSelectOption>
                    <NativeSelectOption value="after">Sau hoàn thiện</NativeSelectOption>
                  </NativeSelect>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Đưa ảnh ${i + 1} lên`}
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                  className={FOCUS}
                >
                  <ArrowUpIcon aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Đưa ảnh ${i + 1} xuống`}
                  disabled={i === images.length - 1}
                  onClick={() => move(i, i + 1)}
                  className={FOCUS}
                >
                  <ArrowDownIcon aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Bỏ ảnh ${i + 1}`}
                  onClick={() => commit(images.filter((_, j) => j !== i))}
                  className={FOCUS}
                >
                  <Trash2Icon aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Pane>
  );
}
