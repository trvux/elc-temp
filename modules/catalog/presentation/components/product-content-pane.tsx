"use client";

import { ArrowDownIcon, ArrowUpIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { RichTextField } from "@/shared/components/rex/patterns/rich-text-field";
import { Button } from "@/shared/components/rex/ui/button";
import { FieldDescription } from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { uploadImageFile } from "@/shared/lib/upload-image";

import {
  HIGHLIGHT_MAX_LEN,
  MAX_HIGHLIGHTS,
  addHighlight,
  isDocEmpty,
  moveHighlight,
  removeHighlight,
  setHighlight,
} from "../../application/productContent";
import type { ProductFormValues } from "../hooks/useProductForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

/**
 * Hai nhóm nội dung: "Mô tả" (bài giới thiệu sản phẩm, soạn giàu định dạng, ảnh trong bài lưu ở `products/content`
 * để không bị cắt tỉ lệ như ảnh sản phẩm) và "Điểm nổi bật" (vài gạch đầu dòng ngắn, hiện cạnh giá).
 */
export function ProductContentPane({
  form,
}: {
  form: UseFormReturn<ProductFormValues>;
}) {
  const { control, setValue } = form;
  const description = useWatch({ control, name: "description" });
  const highlights = (useWatch({ control, name: "highlights" }) ??
    []) as string[];
  const baseId = useId();
  // Sau "Thêm ý" đưa con trỏ vào ô mới để gõ luôn (bàn phím và điện thoại).
  const focusNew = useRef(false);
  useEffect(() => {
    if (!focusNew.current) return;
    focusNew.current = false;
    document.getElementById(`${baseId}-${highlights.length - 1}`)?.focus();
  }, [highlights.length, baseId]);

  const commitHighlights = (next: string[]) =>
    setValue("highlights", next, { shouldDirty: true });

  return (
    <>
      <div id="mo-ta" className="scroll-mt-3">
        <Pane
          title="Mô tả"
          description="Bài giới thiệu sản phẩm: đặc điểm, cách chọn công suất, lưu ý lắp đặt. Hiện ở trang chi tiết."
        >
          <RichTextField
            label="Mô tả sản phẩm"
            value={description}
            onChange={(doc) =>
              setValue("description", doc, { shouldDirty: true })
            }
            uploadImage={(file) =>
              uploadImageFile(file, "products/content", file.name)
            }
            placeholder="Viết mô tả sản phẩm…"
          />
          {isDocEmpty(description) && (
            <FieldDescription>
              Chưa có mô tả. Trang chi tiết sẽ thiếu phần giới thiệu.
            </FieldDescription>
          )}
        </Pane>
      </div>

      <div id="diem-noi-bat" className="scroll-mt-3">
        <Pane
          title="Điểm nổi bật"
          description={`Tối đa ${MAX_HIGHLIGHTS} ý, mỗi ý một dòng ngắn (dưới ${HIGHLIGHT_MAX_LEN} ký tự).`}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={highlights.length >= MAX_HIGHLIGHTS}
              onClick={() => {
                focusNew.current = true;
                commitHighlights(addHighlight(highlights));
              }}
              className={FOCUS}
            >
              <PlusIcon aria-hidden />
              Thêm ý
            </Button>
          }
        >
          {highlights.length === 0 ? (
            <FieldDescription>Chưa có điểm nổi bật nào.</FieldDescription>
          ) : (
            <ul className="flex flex-col gap-2">
              {highlights.map((text, i) => (
                <li key={i} className="flex items-center gap-1">
                  <Input
                    id={`${baseId}-${i}`}
                    aria-label={`Điểm nổi bật ${i + 1}`}
                    value={text}
                    maxLength={HIGHLIGHT_MAX_LEN}
                    placeholder="Ví dụ: Tiết kiệm điện nhờ Inverter"
                    onChange={(e) =>
                      commitHighlights(
                        setHighlight(highlights, i, e.target.value),
                      )
                    }
                    className={FOCUS}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Đưa ý ${i + 1} lên`}
                    disabled={i === 0}
                    onClick={() =>
                      commitHighlights(moveHighlight(highlights, i, i - 1))
                    }
                    className={FOCUS}
                  >
                    <ArrowUpIcon aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Đưa ý ${i + 1} xuống`}
                    disabled={i === highlights.length - 1}
                    onClick={() =>
                      commitHighlights(moveHighlight(highlights, i, i + 1))
                    }
                    className={FOCUS}
                  >
                    <ArrowDownIcon aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Bỏ ý ${i + 1}`}
                    onClick={() =>
                      commitHighlights(removeHighlight(highlights, i))
                    }
                    className={FOCUS}
                  >
                    <Trash2Icon aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Pane>
      </div>
    </>
  );
}
