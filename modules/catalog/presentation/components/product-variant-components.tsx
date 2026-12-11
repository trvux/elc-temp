"use client";

import { PlusIcon, XIcon } from "lucide-react";
import { useFormState, useWatch, type UseFormReturn } from "react-hook-form";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
import { Button } from "@/shared/components/rex/ui/button";
import { Field, FieldError, FieldLabel } from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { cn } from "@/shared/lib/utils";

import type { ProductFormValues } from "../hooks/useProductForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";

/**
 * Bộ linh kiện của một biến thể (ví dụ bộ máy lạnh = dàn lạnh + dàn nóng). Linh kiện là một biến thể
 * khác của cùng sản phẩm, chỉ một cấp. Chỉ hiện khi sản phẩm có từ hai biến thể trở lên.
 */
export function VariantComponents({
  form,
  index,
  mobile,
}: {
  form: UseFormReturn<ProductFormValues>;
  index: number;
  mobile: boolean;
}) {
  const { control, getValues, setValue } = form;
  const { errors } = useFormState({ control });
  const variants = useWatch({ control, name: "variants" }) ?? [];
  const components = variants[index]?.components ?? [];
  const bundleError = errors.variants?.[index]?.components;

  // Biến thể khác làm linh kiện, ghi theo số thứ tự (Go nhận chỉ số trong cùng mảng).
  const items = variants
    .map((v, i) => ({
      value: String(i),
      label: `Biến thể ${i + 1}${v.mpn ? ` — ${v.mpn}` : ""}`,
    }))
    .filter((it) => Number(it.value) !== index);

  if (variants.length < 2 && components.length === 0) return null;

  function setComponents(
    next: ProductFormValues["variants"][number]["components"],
  ) {
    setValue(`variants.${index}.components`, next, { shouldDirty: true });
  }

  function add() {
    const taken = new Set(
      getValues(`variants.${index}.components`).map((c) => c.componentIndex),
    );
    const pick = items.find((it) => !taken.has(Number(it.value))) ?? items[0];
    if (!pick) return;
    setComponents([
      ...getValues(`variants.${index}.components`),
      { componentIndex: Number(pick.value), quantity: 1, role: "" },
    ]);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium">Bộ linh kiện</span>
        <p className="text-sm text-muted-foreground">
          Nếu biến thể này là một bộ (ví dụ dàn lạnh + dàn nóng), chọn các biến
          thể là linh kiện của nó.
        </p>
      </div>

      {components.map((c, k) => (
        <div
          key={k}
          className="grid items-start gap-3 @sm:grid-cols-[1fr_6rem_1fr_auto]"
        >
          <Field>
            <FieldLabel htmlFor={`bt-${index}-lk-${k}`} className={LABEL}>
              Linh kiện
            </FieldLabel>
            <FilterSelect
              id={`bt-${index}-lk-${k}`}
              label={`Linh kiện ${k + 1} của biến thể ${index + 1}`}
              items={items}
              value={String(c.componentIndex)}
              onChange={(v) =>
                setComponents(
                  components.map((x, i) =>
                    i === k ? { ...x, componentIndex: Number(v) } : x,
                  ),
                )
              }
              mobile={mobile}
              className={cn("@xl:w-full", FOCUS)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`bt-${index}-lk-sl-${k}`} className={LABEL}>
              Số lượng
            </FieldLabel>
            <Input
              id={`bt-${index}-lk-sl-${k}`}
              type="number"
              inputMode="numeric"
              min={1}
              value={Number.isFinite(c.quantity) ? c.quantity : ""}
              onChange={(e) =>
                setComponents(
                  components.map((x, i) =>
                    i === k
                      ? {
                          ...x,
                          quantity:
                            e.target.value === "" ? 0 : Number(e.target.value),
                        }
                      : x,
                  ),
                )
              }
              className={FOCUS}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`bt-${index}-lk-vt-${k}`} className={LABEL}>
              Vai trò
            </FieldLabel>
            <Input
              id={`bt-${index}-lk-vt-${k}`}
              value={c.role ?? ""}
              placeholder="Dàn lạnh"
              onChange={(e) =>
                setComponents(
                  components.map((x, i) =>
                    i === k ? { ...x, role: e.target.value } : x,
                  ),
                )
              }
              className={FOCUS}
            />
          </Field>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Xoá linh kiện ${k + 1} của biến thể ${index + 1}`}
            onClick={() => setComponents(components.filter((_, i) => i !== k))}
            className={cn("self-end", FOCUS)}
          >
            <XIcon aria-hidden />
          </Button>
        </div>
      ))}

      {typeof bundleError?.message === "string" && (
        <FieldError>{bundleError.message}</FieldError>
      )}

      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={add}
        disabled={items.length === 0}
        className={cn("w-fit", FOCUS)}
      >
        <PlusIcon aria-hidden />
        Thêm linh kiện
      </Button>
    </div>
  );
}
