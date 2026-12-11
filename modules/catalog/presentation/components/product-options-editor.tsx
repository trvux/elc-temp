"use client";

import { PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import {
  useFormState,
  useWatch,
  type UseFieldArrayReturn,
  type UseFormReturn,
} from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/shared/components/rex/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { cn } from "@/shared/lib/utils";

import {
  renameOptionInSelections,
  renameValueInSelections,
  stripOptionFromSelections,
  variantsUsingValue,
} from "../../application/productOptions";
import type { ProductFormValues } from "../hooks/useProductForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";

/**
 * Tuỳ chọn của sản phẩm (ví dụ "Điện áp": 1 pha, 3 pha). Mỗi biến thể chọn một giá trị cho từng tuỳ chọn.
 * Đổi tên tuỳ chọn hay giá trị kéo theo lựa chọn của các biến thể; không xoá giá trị đang có biến thể dùng.
 */
export function ProductOptionsEditor({
  form,
  array,
}: {
  form: UseFormReturn<ProductFormValues>;
  array: Pick<
    UseFieldArrayReturn<ProductFormValues, "options">,
    "fields" | "append" | "remove"
  >;
}) {
  const { control, getValues, setValue } = form;
  const { errors } = useFormState({ control });
  const { fields, append, remove } = array;
  const options = useWatch({ control, name: "options" }) ?? [];

  /** Ghi lại lựa chọn của từng biến thể sau khi đổi tên / xoá (chỉ chạm optionSelections). */
  function syncSelections(next: ProductFormValues["variants"]) {
    next.forEach((v, j) =>
      setValue(`variants.${j}.optionSelections`, v.optionSelections, {
        shouldDirty: true,
      }),
    );
  }

  function setName(i: number, name: string) {
    const from = getValues(`options.${i}.name`) ?? "";
    setValue(`options.${i}.name`, name, {
      shouldDirty: true,
      shouldValidate: !!errors.options,
    });
    if (from !== name)
      syncSelections(
        renameOptionInSelections(getValues("variants"), from, name),
      );
  }

  function setValueAt(i: number, j: number, value: string) {
    const name = getValues(`options.${i}.name`) ?? "";
    const from = getValues(`options.${i}.values.${j}`) ?? "";
    setValue(`options.${i}.values.${j}`, value, {
      shouldDirty: true,
      shouldValidate: !!errors.options,
    });
    if (from !== value)
      syncSelections(
        renameValueInSelections(getValues("variants"), name, from, value),
      );
  }

  function addValue(i: number) {
    setValue(
      `options.${i}.values`,
      [...(getValues(`options.${i}.values`) ?? []), ""],
      {
        shouldDirty: true,
      },
    );
  }

  function removeValue(i: number, j: number) {
    const name = getValues(`options.${i}.name`) ?? "";
    const value = getValues(`options.${i}.values.${j}`) ?? "";
    const used = value
      ? variantsUsingValue(getValues("variants"), name, value)
      : [];
    if (used.length > 0) {
      return void toast.error(
        `Biến thể ${used[0] + 1} đang dùng giá trị "${value}". Đổi biến thể đó trước.`,
      );
    }
    setValue(
      `options.${i}.values`,
      (getValues(`options.${i}.values`) ?? []).filter((_, k) => k !== j),
      { shouldDirty: true },
    );
  }

  function removeOption(i: number) {
    const name = getValues(`options.${i}.name`) ?? "";
    remove(i);
    syncSelections(stripOptionFromSelections(getValues("variants"), name));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-medium">Tuỳ chọn</h3>
        <p className="text-sm text-muted-foreground">
          Dùng khi cùng một sản phẩm có nhiều bản, ví dụ Điện áp: 1 pha, 3 pha.
          Mỗi biến thể bên dưới chọn một giá trị cho từng tuỳ chọn.
        </p>
      </div>

      {fields.map((item, i) => {
        const option = options[i];
        if (!option) return null;
        const optErrors = errors.options?.[i];
        return (
          <FieldSet key={item.id} className="gap-3 rounded-lg bg-muted/40 p-4">
            <div className="flex items-center justify-between gap-2">
              <FieldLegend className="mb-0 text-sm">
                Tuỳ chọn {i + 1}
              </FieldLegend>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => removeOption(i)}
                className={cn("text-destructive hover:text-destructive", FOCUS)}
              >
                <Trash2Icon aria-hidden />
                Xoá tuỳ chọn {i + 1}
              </Button>
            </div>

            <Field data-invalid={optErrors?.name ? true : undefined}>
              <FieldLabel htmlFor={`tc-${i}-ten`} className={LABEL}>
                Tên tuỳ chọn
              </FieldLabel>
              <Input
                id={`tc-${i}-ten`}
                value={option.name}
                onChange={(e) => setName(i, e.target.value)}
                className={FOCUS}
                aria-invalid={optErrors?.name ? true : undefined}
              />
              {optErrors?.name?.message && (
                <FieldError>{optErrors.name.message}</FieldError>
              )}
            </Field>

            <div className="flex flex-col gap-2">
              <span className={cn("text-sm", LABEL)}>Các giá trị</span>
              {option.values.map((value, j) => {
                const valueError = optErrors?.values?.[j];
                return (
                  <Field key={j} data-invalid={valueError ? true : undefined}>
                    <div className="flex items-center gap-2">
                      <Input
                        aria-label={`Giá trị ${j + 1} của tuỳ chọn ${i + 1}`}
                        value={value}
                        onChange={(e) => setValueAt(i, j, e.target.value)}
                        className={FOCUS}
                        aria-invalid={valueError ? true : undefined}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeValue(i, j)}
                        aria-label={`Xoá giá trị ${j + 1} của tuỳ chọn ${i + 1}`}
                        className={FOCUS}
                      >
                        <XIcon aria-hidden />
                      </Button>
                    </div>
                    {valueError?.message && (
                      <FieldError>{valueError.message}</FieldError>
                    )}
                  </Field>
                );
              })}
              {typeof optErrors?.values?.message === "string" && (
                <FieldError>{optErrors.values.message}</FieldError>
              )}
              {typeof optErrors?.values?.root?.message === "string" && (
                <FieldError>{optErrors.values.root.message}</FieldError>
              )}
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => addValue(i)}
                className={cn("w-fit", FOCUS)}
              >
                <PlusIcon aria-hidden />
                Thêm giá trị
              </Button>
            </div>
          </FieldSet>
        );
      })}

      <Button
        type="button"
        variant="secondary"
        onClick={() => append({ name: "", values: [""] })}
        className={cn("w-fit", FOCUS)}
      >
        <PlusIcon aria-hidden />
        Thêm tuỳ chọn
      </Button>
      {fields.length === 0 && (
        <FieldDescription>
          Chưa có tuỳ chọn. Sản phẩm một bản thì không cần.
        </FieldDescription>
      )}
    </div>
  );
}
