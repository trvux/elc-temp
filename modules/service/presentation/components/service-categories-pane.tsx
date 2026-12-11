"use client";

import { Controller, type Control } from "react-hook-form";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { Checkbox } from "@/shared/components/rex/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/shared/components/rex/ui/field";

import type { ServiceFormValues } from "../hooks/useServiceForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";

export interface CategoryOption {
  id: string;
  name: string;
  group?: { name: string } | null;
}

/** Nhóm "Áp dụng cho sản phẩm": tick danh mục sản phẩm nào sẽ hiện dịch vụ này ở khối "Lắp đặt và dịch vụ đi kèm". */
export function ServiceCategoriesPane({
  control,
  categories,
}: {
  control: Control<ServiceFormValues>;
  categories: CategoryOption[];
}) {
  const groups = new Map<string, CategoryOption[]>();
  for (const c of categories) {
    const g = c.group?.name || "Khác";
    groups.set(g, [...(groups.get(g) ?? []), c]);
  }

  return (
    <Pane
      title="Áp dụng cho sản phẩm"
      description="Dịch vụ hiện trong khối “Lắp đặt và dịch vụ đi kèm” của sản phẩm thuộc các danh mục được tích. Tối đa 3 dịch vụ hiện trên mỗi trang sản phẩm."
    >
      <Controller
        control={control}
        name="categoryIds"
        render={({ field }) => {
          const selected = field.value ?? [];
          const toggle = (id: string, on: boolean) =>
            field.onChange(on ? [...selected, id] : selected.filter((x) => x !== id));
          if (groups.size === 0) return <FieldDescription>Chưa có danh mục sản phẩm.</FieldDescription>;
          return (
            <div className="flex flex-col gap-4">
              {[...groups].map(([name, items]) => (
                <fieldset key={name} className="flex min-w-0 flex-col gap-2">
                  <legend className="mb-1 text-sm">{name}</legend>
                  <div className="grid grid-cols-1 gap-2 @xl:grid-cols-2">
                    {items.map((c) => (
                      <Field key={c.id} orientation="horizontal" className="w-auto">
                        <Checkbox
                          id={`dm-${c.id}`}
                          checked={selected.includes(c.id)}
                          onCheckedChange={(on) => toggle(c.id, !!on)}
                          className={FOCUS}
                        />
                        <FieldLabel htmlFor={`dm-${c.id}`} className="font-normal">
                          {c.name}
                        </FieldLabel>
                      </Field>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          );
        }}
      />
    </Pane>
  );
}
