"use client";

import { useWatch, type UseFormReturn } from "react-hook-form";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { Checkbox } from "@/shared/components/rex/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { cn } from "@/shared/lib/utils";

import {
  applicableDefinitions,
  groupDefinitions,
  setAttributeValue,
  staleValueCount,
  valueToRaw,
  type AttrDef,
} from "../../application/productAttributes";
import type { ProductFormValues } from "../hooks/useProductForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";
const NONE = "__none";

/**
 * Nhóm "Thông số": các thuộc tính áp dụng cho danh mục đang chọn (và thuộc tính chung), nhóm theo
 * nhãn (Dàn lạnh, Dàn nóng…). Ô nhập theo kiểu dữ liệu. Thuộc tính bắt buộc của danh mục phải có
 * giá trị mới Lưu được (Go từ chối nếu thiếu). Đổi danh mục thì thông số của danh mục cũ bị bỏ khi Lưu.
 */
export function ProductSpecsPane({
  form,
  definitions,
  errors,
  mobile,
}: {
  form: UseFormReturn<ProductFormValues>;
  definitions: AttrDef[];
  errors: Record<string, string>;
  mobile: boolean;
}) {
  const { control, setValue } = form;
  const categoryId = useWatch({ control, name: "categoryId" }) ?? "";
  const values = useWatch({ control, name: "attributeValues" }) ?? [];
  const applicable = applicableDefinitions(definitions, categoryId);
  const groups = groupDefinitions(applicable);
  const stale = staleValueCount(definitions, categoryId, values);
  const missing = applicable.filter(
    (d) =>
      d.isRequired &&
      !valueToRaw(d, values) &&
      !(
        d.dataType === "multiselect" &&
        values.find((v) => v.attributeDefinitionId === d.id)?.valueOptions
          ?.length
      ),
  ).length;

  function change(def: AttrDef, raw: string | string[]) {
    setValue("attributeValues", setAttributeValue(values, def, raw), {
      shouldDirty: true,
    });
  }

  return (
    <div id="thong-so" className="scroll-mt-3">
      <Pane
        title="Thông số"
        description="Thông số kỹ thuật theo danh mục. Mục có dấu * là bắt buộc của danh mục này."
      >
        <div className="flex flex-col gap-6">
          {!categoryId && (
            <FieldDescription>
              Chọn danh mục ở nhóm Thông tin chính để hiện thông số của danh mục
              đó.
            </FieldDescription>
          )}
          {stale > 0 && (
            <p role="status" className="text-sm text-muted-foreground">
              {stale} thông số của danh mục cũ không áp dụng cho danh mục này,
              sẽ bị bỏ khi Lưu.
            </p>
          )}
          {categoryId && applicable.length === 0 && (
            <FieldDescription>
              Danh mục này chưa có thông số nào.
            </FieldDescription>
          )}
          {missing > 0 && (
            <p role="status" className="text-sm text-muted-foreground">
              Còn {missing} thông số bắt buộc chưa nhập.
            </p>
          )}

          {groups.map((g) => (
            <FieldSet key={g.label} className="gap-4">
              <FieldLegend variant="label" className="mb-3 text-sm font-medium">
                {g.label}
              </FieldLegend>
              <FieldGroup className="gap-4">
                <div className="grid gap-4 @sm:grid-cols-2 @xl:grid-cols-3">
                  {g.items.map((d) => {
                    const id = `ts-${d.id}`;
                    const error = errors[d.id];
                    const label = (
                      <span>
                        {d.name}
                        {d.unit ? (
                          <span className="text-muted-foreground">
                            {" "}
                            ({d.unit})
                          </span>
                        ) : null}
                        {d.isRequired ? <span aria-hidden> *</span> : null}
                      </span>
                    );
                    const raw = valueToRaw(d, values);
                    return (
                      <Field key={d.id} data-invalid={error ? true : undefined}>
                        {d.dataType === "multiselect" ? (
                          <>
                            <span className={cn("text-sm", LABEL)}>
                              {label}
                            </span>
                            <div className="flex flex-col gap-2">
                              {d.options.map((o) => {
                                const list =
                                  values.find(
                                    (v) => v.attributeDefinitionId === d.id,
                                  )?.valueOptions ?? [];
                                const on = list.includes(o);
                                return (
                                  <label
                                    key={o}
                                    className="flex items-center gap-2 text-sm font-normal"
                                  >
                                    <Checkbox
                                      checked={on}
                                      onCheckedChange={(c) =>
                                        change(
                                          d,
                                          c
                                            ? [...list, o]
                                            : list.filter((x) => x !== o),
                                        )
                                      }
                                      className={FOCUS}
                                    />
                                    {o}
                                  </label>
                                );
                              })}
                            </div>
                          </>
                        ) : (
                          <>
                            <FieldLabel htmlFor={id} className={LABEL}>
                              {label}
                            </FieldLabel>
                            {d.dataType === "number" ||
                            d.dataType === "text" ? (
                              <Input
                                id={id}
                                type={
                                  d.dataType === "number" ? "number" : "text"
                                }
                                inputMode={
                                  d.dataType === "number"
                                    ? "decimal"
                                    : undefined
                                }
                                step={
                                  d.dataType === "number" ? "any" : undefined
                                }
                                value={raw}
                                onChange={(e) => change(d, e.target.value)}
                                className={FOCUS}
                                aria-invalid={error ? true : undefined}
                              />
                            ) : (
                              <FilterSelect
                                id={id}
                                label={d.name}
                                mobile={mobile}
                                value={raw === "" ? NONE : raw}
                                onChange={(v) => change(d, v === NONE ? "" : v)}
                                items={[
                                  { value: NONE, label: "Chưa nhập" },
                                  ...(d.dataType === "boolean"
                                    ? [
                                        { value: "true", label: "Có" },
                                        { value: "false", label: "Không" },
                                      ]
                                    : d.options.map((o) => ({
                                        value: o,
                                        label: o,
                                      }))),
                                ]}
                                className={cn("@xl:w-full", FOCUS)}
                              />
                            )}
                          </>
                        )}
                        {error && <FieldError>{error}</FieldError>}
                      </Field>
                    );
                  })}
                </div>
              </FieldGroup>
            </FieldSet>
          ))}
        </div>
      </Pane>
    </div>
  );
}
