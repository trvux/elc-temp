"use client";

import { ImagePlusIcon, Trash2Icon } from "lucide-react";
import Image from "next/image";
import { useRef, useState } from "react";
import { Controller, type Control } from "react-hook-form";
import { toast } from "sonner";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button } from "@/shared/components/rex/ui/button";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { convertToWebP } from "@/shared/lib/image";
import { uploadImageFile } from "@/shared/lib/upload-image";

import type { ProjectTypeFormValues } from "../hooks/useProjectTypeForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const MAX_SIDE = 2000;

/** Nhóm "Ảnh đại diện": một ảnh (thu nhỏ + đổi WebP ở trình duyệt), dùng ở trang phân khúc và khi chia sẻ link. */
export function ProjectTypeImagePane({ control }: { control: Control<ProjectTypeFormValues> }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  return (
    <Pane title="Ảnh đại diện" description="Hiện ở thẻ loại công trình và khi chia sẻ link.">
      <Controller
        control={control}
        name="image"
        render={({ field }) => {
          async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setUploading(true);
            try {
              const webp = await convertToWebP(file, 0.85, MAX_SIDE);
              field.onChange(await uploadImageFile(webp, "project-types", webp.name));
            } catch {
              toast.error(`${file.name}: không tải lên được`);
            } finally {
              setUploading(false);
            }
          }

          return (
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex aspect-video w-40 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                {field.value ? (
                  <Image
                    src={field.value}
                    alt=""
                    width={160}
                    height={90}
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
                aria-label="Chọn ảnh đại diện loại công trình"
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
                {uploading ? "Đang tải…" : field.value ? "Đổi ảnh" : "Tải ảnh"}
              </Button>
              {field.value && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => field.onChange(null)}
                  className={FOCUS}
                >
                  <Trash2Icon aria-hidden />
                  Bỏ
                </Button>
              )}
            </div>
          );
        }}
      />
    </Pane>
  );
}
