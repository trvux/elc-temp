"use client";

import {
  ArrowDownIcon,
  ArrowUpIcon,
  ImagePlusIcon,
  StarIcon,
  Trash2Icon,
} from "lucide-react";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { toast } from "sonner";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button } from "@/shared/components/rex/ui/button";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { convertToWebP } from "@/shared/lib/image";
import type { ImageAsset } from "@/shared/lib/image-asset";
import { uploadImageFileWithVariants } from "@/shared/lib/upload-image";

import {
  MAX_IMAGES,
  addImages,
  checkImageFile,
  makeCover,
  moveImage,
  removeImage,
  setImageAlt,
} from "../../application/productImages";
import type { ProductFormValues } from "../hooks/useProductForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
/** Cạnh dài tối đa sau khi thu nhỏ: đủ nét cho trang chi tiết, nhẹ để tải nhanh. */
const MAX_SIDE = 2000;

/**
 * Nhóm "Ảnh": tải nhiều ảnh (thu nhỏ + đổi WebP ở trình duyệt, Go cắt thêm tỉ lệ 1:1 và 4:3),
 * ảnh đầu là ảnh đại diện, sắp lại bằng nút lên/xuống, mỗi ảnh có mô tả (alt) cho SEO và người đọc màn hình.
 * Bỏ ảnh khỏi sản phẩm không xoá file trên kho ảnh.
 */
export function ProductImagesPane({
  form,
}: {
  form: UseFormReturn<ProductFormValues>;
}) {
  const { control, setValue } = form;
  const images = (useWatch({ control, name: "images" }) ?? []) as ImageAsset[];
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const full = images.length >= MAX_IMAGES;

  function commit(next: ImageAsset[]) {
    setValue("images", next, { shouldDirty: true });
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    setBusy((n) => n + files.length);
    const uploaded: ImageAsset[] = [];
    for (const file of files) {
      const problem = checkImageFile(file);
      if (problem) {
        toast.error(problem);
      } else {
        try {
          const webp = await convertToWebP(file, 0.85, MAX_SIDE);
          const { url, cropVariants } = await uploadImageFileWithVariants(
            webp,
            "products",
            webp.name,
          );
          uploaded.push(cropVariants ? { url, cropVariants } : { url });
        } catch {
          toast.error(`${file.name}: không tải lên được`);
        }
      }
      setBusy((n) => n - 1);
    }
    if (uploaded.length > 0) {
      // Đọc lại danh sách mới nhất: người dùng có thể đã sắp lại ảnh trong lúc tải.
      const { images: next, dropped } = addImages(
        (form.getValues("images") ?? []) as ImageAsset[],
        uploaded,
      );
      commit(next);
      toast.success(
        `Đã tải ${uploaded.length - dropped} ảnh. Bấm Lưu để giữ lại.`,
      );
      if (dropped > 0)
        toast.error(`Tối đa ${MAX_IMAGES} ảnh: bỏ ${dropped} ảnh cuối`);
    }
  }

  return (
    <div id="anh" className="scroll-mt-3">
      <Pane
        title="Ảnh"
        description="Ảnh đầu tiên là ảnh đại diện, hiện ở danh sách và khi chia sẻ link."
        action={
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={full || busy > 0}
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
          id={inputId}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          tabIndex={-1}
          aria-label="Chọn ảnh sản phẩm"
          onChange={onPick}
        />
        {images.length === 0 ? (
          <FieldDescription>
            Chưa có ảnh. Sản phẩm không ảnh sẽ hiện khung trống trên website.
          </FieldDescription>
        ) : (
          <ul className="flex flex-col gap-4">
            {images.map((img, i) => (
              <li key={img.url} className="flex flex-col gap-2">
                <div className="flex items-end gap-3">
                  <div className="relative size-24 shrink-0 overflow-hidden rounded-lg bg-muted">
                    <Image
                      src={img.url}
                      alt={img.alt ?? ""}
                      width={96}
                      height={96}
                      sizes="96px"
                      className="size-24 object-cover"
                    />
                  </div>
                  <Field className="min-w-0 flex-1">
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
                      placeholder="Ví dụ: Dàn lạnh giấu trần Daikin 6HP"
                      onChange={(e) =>
                        commit(setImageAlt(images, i, e.target.value))
                      }
                      className={FOCUS}
                    />
                  </Field>
                </div>
                <div className="flex flex-wrap items-center gap-1">
                  {i === 0 ? (
                    <span className="inline-flex h-9 items-center gap-1 px-2 text-xs text-muted-foreground">
                      <StarIcon aria-hidden className="size-3" />
                      Đại diện
                    </span>
                  ) : (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => commit(makeCover(images, i))}
                      className={FOCUS}
                    >
                      <StarIcon aria-hidden />
                      Đặt làm đại diện
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Đưa ảnh ${i + 1} lên`}
                    disabled={i === 0}
                    onClick={() => commit(moveImage(images, i, i - 1))}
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
                    onClick={() => commit(moveImage(images, i, i + 1))}
                    className={FOCUS}
                  >
                    <ArrowDownIcon aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Bỏ ảnh ${i + 1}`}
                    onClick={() => commit(removeImage(images, i))}
                    className={FOCUS}
                  >
                    <Trash2Icon aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {full && (
          <FieldDescription>
            Đã đủ {MAX_IMAGES} ảnh. Bỏ bớt ảnh để thêm ảnh khác.
          </FieldDescription>
        )}
      </Pane>
    </div>
  );
}
