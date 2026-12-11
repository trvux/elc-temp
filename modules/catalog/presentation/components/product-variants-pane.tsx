"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import {
  Controller,
  useFormState,
  useWatch,
  type UseFieldArrayReturn,
  type UseFormReturn,
} from "react-hook-form";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { Badge } from "@/shared/components/rex/ui/badge";
import { Button } from "@/shared/components/rex/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Switch } from "@/shared/components/rex/ui/switch";
import { cn } from "@/shared/lib/utils";

import { missingCombos } from "../../application/productOptions";
import {
  canRemoveVariant,
  discountPercent,
  newVariant,
  nextDefaultAfterRemove,
  optionLabel,
  removeVariantFixComponents,
} from "../../application/productVariants";
import { VARIANT_STOCK_STATUS_MAP } from "../../domain/constants";
import { VariantComponents } from "./product-variant-components";
import { ProductOptionsEditor } from "./product-options-editor";
import type { ProductFormValues } from "../hooks/useProductForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";
const STOCK_ITEMS = Object.entries(VARIANT_STOCK_STATUS_MAP).map(
  ([value, label]) => ({ value, label }),
);

/** "" hoặc không phải số thì trả null; ngược lại trả số (giữ cả số âm để lúc lưu báo đúng ô). */
function toNumber(raw: string): number | null {
  if (raw.trim() === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

/**
 * Nhóm "Giá và biến thể". Mỗi biến thể là một khối FieldSet (xếp dọc ở điện thoại, lưới ở máy tính)
 * vì mỗi biến thể có 11 trường, quá rộng cho một bảng ngang. Có thêm bảng tuỳ chọn, chọn tổ hợp
 * cho từng biến thể và bộ linh kiện.
 */
export function ProductVariantsPane({
  form,
  array,
  optionsArray,
  mobile,
}: {
  form: UseFormReturn<ProductFormValues>;
  array: Pick<
    UseFieldArrayReturn<ProductFormValues, "variants">,
    "fields" | "append" | "remove"
  >;
  optionsArray: Pick<
    UseFieldArrayReturn<ProductFormValues, "options">,
    "fields" | "append" | "remove"
  >;
  mobile: boolean;
}) {
  const { control, getValues, setValue } = form;
  const { errors } = useFormState({ control });
  const { fields, append, remove } = array;
  const variants = useWatch({ control, name: "variants" }) ?? [];
  const options = useWatch({ control, name: "options" }) ?? [];
  const missing = missingCombos(options, variants);
  const canRemove = canRemoveVariant(variants);

  function makeDefault(index: number) {
    getValues("variants").forEach((_, j) => {
      setValue(`variants.${j}.isDefault`, j === index, { shouldDirty: true });
    });
  }

  function removeAt(index: number) {
    const flags = getValues("variants").map((v) => v.isDefault);
    const wasDefault = flags[index];
    const next = nextDefaultAfterRemove(flags, index);
    const fixed = removeVariantFixComponents(getValues("variants"), index);
    remove(index);
    fixed.forEach((v, j) =>
      setValue(`variants.${j}.components`, v.components, { shouldDirty: true }),
    );
    if (wasDefault)
      setValue(`variants.${next}.isDefault`, true, { shouldDirty: true });
  }

  function pickOption(index: number, optionName: string, value: string) {
    const rest = getValues(`variants.${index}.optionSelections`).filter(
      (x) => x.optionName !== optionName,
    );
    setValue(
      `variants.${index}.optionSelections`,
      [...rest, { optionName, value }],
      { shouldDirty: true },
    );
  }

  function addMissing() {
    missing.forEach((combo, k) =>
      append({ ...newVariant(fields.length + k), optionSelections: combo }),
    );
  }

  function syncDiscount(index: number, original: number, sale: number | null) {
    setValue(
      `variants.${index}.discountPercent`,
      discountPercent(original, sale),
      { shouldDirty: true },
    );
  }

  return (
    <div id="gia-va-bien-the" className="scroll-mt-3">
      <Pane
        title="Giá và biến thể"
        description="Mỗi biến thể là một mã model bán được, có giá và tồn kho riêng. Cần ít nhất một."
      >
        <div className="flex flex-col gap-6">
          <ProductOptionsEditor form={form} array={optionsArray} />
          {fields.map((item, i) => {
            const v = variants[i];
            if (!v) return null;
            const label = optionLabel(v.optionSelections ?? []);
            return (
              <FieldSet
                key={item.id}
                className="gap-4 rounded-lg bg-muted/40 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <FieldLegend className="mb-0 flex min-w-0 flex-wrap items-center gap-2">
                    <span>Biến thể {i + 1}</span>
                    {label && (
                      <span className="text-sm font-normal text-muted-foreground">
                        {label}
                      </span>
                    )}
                    {v.isDefault && <Badge variant="secondary">Mặc định</Badge>}
                    {!v.isActive && <Badge variant="outline">Đang ẩn</Badge>}
                    {v.isComponentOnly && (
                      <Badge variant="outline">Linh kiện</Badge>
                    )}
                  </FieldLegend>
                  {canRemove && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeAt(i)}
                      className={cn(
                        "text-destructive hover:text-destructive",
                        FOCUS,
                      )}
                    >
                      <Trash2Icon aria-hidden />
                      Xoá biến thể {i + 1}
                    </Button>
                  )}
                </div>

                <FieldGroup className="gap-4">
                  {options.length > 0 && (
                    <Field
                      data-invalid={
                        errors.variants?.[i]?.optionSelections
                          ? true
                          : undefined
                      }
                    >
                      <div className="grid gap-4 @sm:grid-cols-2 @xl:grid-cols-3">
                        {options.map((o, k) => (
                          <Field key={k}>
                            <FieldLabel
                              htmlFor={`bt-${i}-tc-${k}`}
                              className={LABEL}
                            >
                              {o.name || `Tuỳ chọn ${k + 1}`}
                            </FieldLabel>
                            <FilterSelect
                              id={`bt-${i}-tc-${k}`}
                              label={`${o.name || `Tuỳ chọn ${k + 1}`} của biến thể ${i + 1}`}
                              items={o.values
                                .filter((x) => x.trim())
                                .map((x) => ({ value: x, label: x }))}
                              value={
                                v.optionSelections.find(
                                  (x) => x.optionName === o.name,
                                )?.value ?? ""
                              }
                              onChange={(val) => pickOption(i, o.name, val)}
                              mobile={mobile}
                              className={cn("@xl:w-full", FOCUS)}
                            />
                          </Field>
                        ))}
                      </div>
                      {typeof errors.variants?.[i]?.optionSelections
                        ?.message === "string" && (
                        <FieldError>
                          {errors.variants[i]?.optionSelections?.message}
                        </FieldError>
                      )}
                    </Field>
                  )}
                  <div className="grid gap-4 @sm:grid-cols-2 @xl:grid-cols-3">
                    <Controller
                      control={control}
                      name={`variants.${i}.mpn`}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid || undefined}>
                          <FieldLabel htmlFor={`bt-${i}-mpn`} className={LABEL}>
                            Mã model (MPN)
                          </FieldLabel>
                          <Input
                            id={`bt-${i}-mpn`}
                            {...field}
                            className={FOCUS}
                            aria-invalid={fieldState.invalid || undefined}
                          />
                          {fieldState.error && (
                            <FieldError>{fieldState.error.message}</FieldError>
                          )}
                        </Field>
                      )}
                    />
                    <Controller
                      control={control}
                      name={`variants.${i}.sku`}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid || undefined}>
                          <FieldLabel htmlFor={`bt-${i}-sku`} className={LABEL}>
                            SKU
                          </FieldLabel>
                          <Input
                            id={`bt-${i}-sku`}
                            {...field}
                            value={field.value ?? ""}
                            className={FOCUS}
                            aria-invalid={fieldState.invalid || undefined}
                          />
                          {fieldState.error && (
                            <FieldError>{fieldState.error.message}</FieldError>
                          )}
                        </Field>
                      )}
                    />
                    <Controller
                      control={control}
                      name={`variants.${i}.gtin`}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid || undefined}>
                          <FieldLabel
                            htmlFor={`bt-${i}-gtin`}
                            className={LABEL}
                          >
                            Mã vạch (GTIN)
                          </FieldLabel>
                          <Input
                            id={`bt-${i}-gtin`}
                            {...field}
                            value={field.value ?? ""}
                            className={FOCUS}
                            aria-invalid={fieldState.invalid || undefined}
                          />
                          {fieldState.error && (
                            <FieldError>{fieldState.error.message}</FieldError>
                          )}
                        </Field>
                      )}
                    />
                  </div>

                  <div className="grid gap-4 @sm:grid-cols-2 @xl:grid-cols-3">
                    <Controller
                      control={control}
                      name={`variants.${i}.originalPrice`}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid || undefined}>
                          <FieldLabel
                            htmlFor={`bt-${i}-gia-goc`}
                            className={LABEL}
                          >
                            Giá gốc (₫)
                          </FieldLabel>
                          <Input
                            id={`bt-${i}-gia-goc`}
                            type="number"
                            inputMode="numeric"
                            min={0}
                            step={1000}
                            name={field.name}
                            ref={field.ref}
                            onBlur={field.onBlur}
                            value={field.value || ""}
                            onChange={(e) => {
                              const n = toNumber(e.target.value) ?? 0;
                              field.onChange(n);
                              syncDiscount(
                                i,
                                n,
                                getValues(`variants.${i}.salePrice`) ?? null,
                              );
                            }}
                            className={FOCUS}
                            aria-invalid={fieldState.invalid || undefined}
                          />
                          {fieldState.error && (
                            <FieldError>{fieldState.error.message}</FieldError>
                          )}
                        </Field>
                      )}
                    />
                    <Controller
                      control={control}
                      name={`variants.${i}.salePrice`}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid || undefined}>
                          <FieldLabel
                            htmlFor={`bt-${i}-gia-ban`}
                            className={LABEL}
                          >
                            Giá bán (₫)
                          </FieldLabel>
                          <Input
                            id={`bt-${i}-gia-ban`}
                            type="number"
                            inputMode="numeric"
                            min={0}
                            step={1000}
                            name={field.name}
                            ref={field.ref}
                            onBlur={field.onBlur}
                            value={field.value || ""}
                            onChange={(e) => {
                              const n = toNumber(e.target.value);
                              field.onChange(n);
                              syncDiscount(
                                i,
                                getValues(`variants.${i}.originalPrice`),
                                n,
                              );
                            }}
                            className={FOCUS}
                            aria-invalid={fieldState.invalid || undefined}
                          />
                          {fieldState.error ? (
                            <FieldError>{fieldState.error.message}</FieldError>
                          ) : (
                            <FieldDescription>
                              Để trống nếu không giảm giá.
                            </FieldDescription>
                          )}
                        </Field>
                      )}
                    />
                    <Field>
                      <span
                        className={cn("text-sm", LABEL)}
                        id={`bt-${i}-giam-nhan`}
                      >
                        Giảm
                      </span>
                      <output
                        aria-labelledby={`bt-${i}-giam-nhan`}
                        className="flex h-9 items-center text-sm tabular-nums"
                      >
                        {v.discountPercent ?? 0}%
                      </output>
                      <FieldDescription>
                        Tự tính từ giá gốc và giá bán.
                      </FieldDescription>
                    </Field>
                  </div>

                  <div className="grid gap-4 @sm:grid-cols-2 @xl:grid-cols-3">
                    <Controller
                      control={control}
                      name={`variants.${i}.stockStatus`}
                      render={({ field }) => (
                        <Field>
                          <FieldLabel htmlFor={`bt-${i}-kho`} className={LABEL}>
                            Tồn kho
                          </FieldLabel>
                          <FilterSelect
                            id={`bt-${i}-kho`}
                            label="Tồn kho"
                            items={STOCK_ITEMS}
                            value={field.value}
                            onChange={field.onChange}
                            mobile={mobile}
                            className={cn("@xl:w-full", FOCUS)}
                          />
                        </Field>
                      )}
                    />
                    <Controller
                      control={control}
                      name={`variants.${i}.weight`}
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid || undefined}>
                          <FieldLabel
                            htmlFor={`bt-${i}-can-nang`}
                            className={LABEL}
                          >
                            Cân nặng
                          </FieldLabel>
                          <Input
                            id={`bt-${i}-can-nang`}
                            type="number"
                            inputMode="decimal"
                            min={0}
                            step="any"
                            name={field.name}
                            ref={field.ref}
                            onBlur={field.onBlur}
                            value={field.value ?? ""}
                            onChange={(e) =>
                              field.onChange(toNumber(e.target.value))
                            }
                            className={FOCUS}
                            aria-invalid={fieldState.invalid || undefined}
                          />
                          {fieldState.error && (
                            <FieldError>{fieldState.error.message}</FieldError>
                          )}
                        </Field>
                      )}
                    />
                  </div>

                  <div className="flex flex-col gap-3">
                    <Controller
                      control={control}
                      name={`variants.${i}.isActive`}
                      render={({ field }) => (
                        <Field orientation="horizontal">
                          <FieldContent>
                            <FieldLabel
                              htmlFor={`bt-${i}-ban`}
                              className="font-normal"
                            >
                              Đang bán
                            </FieldLabel>
                            <FieldDescription>
                              Tắt thì biến thể ẩn khỏi website.
                            </FieldDescription>
                          </FieldContent>
                          <Switch
                            id={`bt-${i}-ban`}
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className={FOCUS}
                          />
                        </Field>
                      )}
                    />
                    <Field orientation="horizontal">
                      <FieldContent>
                        <FieldLabel
                          htmlFor={`bt-${i}-mac-dinh`}
                          className="font-normal"
                        >
                          Biến thể mặc định
                        </FieldLabel>
                        <FieldDescription>
                          {v.isDefault
                            ? "Giá và tồn kho của sản phẩm lấy theo biến thể này. Muốn đổi, bật ở biến thể khác."
                            : "Bật để lấy biến thể này làm mặc định, biến thể đang mặc định sẽ tắt."}
                        </FieldDescription>
                      </FieldContent>
                      <Switch
                        id={`bt-${i}-mac-dinh`}
                        checked={v.isDefault}
                        disabled={v.isDefault}
                        onCheckedChange={(checked) => checked && makeDefault(i)}
                        className={FOCUS}
                      />
                    </Field>
                    <Controller
                      control={control}
                      name={`variants.${i}.isComponentOnly`}
                      render={({ field }) => (
                        <Field orientation="horizontal">
                          <FieldContent>
                            <FieldLabel
                              htmlFor={`bt-${i}-linh-kien`}
                              className="font-normal"
                            >
                              Chỉ là linh kiện
                            </FieldLabel>
                            <FieldDescription>
                              Không bán riêng, chỉ nằm trong một bộ.
                            </FieldDescription>
                          </FieldContent>
                          <Switch
                            id={`bt-${i}-linh-kien`}
                            checked={field.value}
                            onCheckedChange={field.onChange}
                            className={FOCUS}
                          />
                        </Field>
                      )}
                    />
                  </div>
                  <VariantComponents form={form} index={i} mobile={mobile} />
                </FieldGroup>
              </FieldSet>
            );
          })}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => append(newVariant(fields.length))}
            className={cn("w-fit", FOCUS)}
          >
            <PlusIcon aria-hidden />
            Thêm biến thể
          </Button>
          {missing.length > 0 && variants.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              onClick={addMissing}
              className={cn("w-fit", FOCUS)}
            >
              <PlusIcon aria-hidden />
              Thêm {missing.length} tổ hợp còn thiếu
            </Button>
          )}
        </div>
      </Pane>
    </div>
  );
}
