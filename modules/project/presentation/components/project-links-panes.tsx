"use client";

import { Controller, useWatch, type UseFormReturn } from "react-hook-form";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button } from "@/shared/components/rex/ui/button";
import { Checkbox } from "@/shared/components/rex/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@/shared/components/rex/ui/field";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { SERVICE_LINES, SERVICE_LINE_ORDER } from "@/modules/service/domain/line";

import type { ProjectFormValues } from "../hooks/useProjectForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";
const NONE = "none";

export interface ProjectTypeOption {
  id: string;
  name: string;
  categories?: { id: string }[];
}
export interface CategoryOption {
  id: string;
  name: string;
  group?: { name: string } | null;
}
export interface ServiceOption {
  id: string;
  title: string;
  line?: string;
}

/**
 * Nhóm "Loại hình và thiết bị": chọn loại hình thì (khi thêm mới, hoặc khi người dùng vừa đổi loại hình)
 * điền sẵn thiết bị theo mẫu của loại hình; mỗi thiết bị gắn mới hoặc cũ.
 */
export function ProjectEquipmentPane({
  form,
  isNew,
  projectTypes,
  categories,
}: {
  form: UseFormReturn<ProjectFormValues>;
  isNew: boolean;
  projectTypes: ProjectTypeOption[];
  categories: CategoryOption[];
}) {
  const mobile = useIsMobile();
  const { control, setValue } = form;
  const typeId = useWatch({ control, name: "projectTypeId" });
  const picked = useWatch({ control, name: "categories" }) ?? [];

  const groups = new Map<string, CategoryOption[]>();
  for (const c of categories) {
    const g = c.group?.name || "Khác";
    groups.set(g, [...(groups.get(g) ?? []), c]);
  }
  const set = (next: ProjectFormValues["categories"]) =>
    setValue("categories", next, { shouldDirty: true });
  const has = (id: string, condition: "new" | "used") =>
    picked.some((x) => x.id === id && x.condition === condition);
  const toggle = (id: string, condition: "new" | "used", on: boolean) =>
    set(on ? [...picked, { id, condition }] : picked.filter((x) => !(x.id === id && x.condition === condition)));

  return (
    <Pane title="Loại hình và thiết bị" description="Loại hình công trình và các dòng thiết bị đã lắp thực tế.">
      <Controller
        control={control}
        name="projectTypeId"
        render={({ field }) => (
          <Field>
            <FieldLabel htmlFor="loai-hinh" className={LABEL}>
              Loại hình công trình
            </FieldLabel>
            <FilterSelect
              id="loai-hinh"
              label="Loại hình công trình"
              items={[
                { value: NONE, label: "Không chọn loại hình" },
                ...projectTypes.map((t) => ({ value: t.id, label: t.name })),
              ]}
              value={field.value || NONE}
              onChange={(v) => {
                const val = v === NONE ? "" : v;
                field.onChange(val);
                if (isNew || form.formState.dirtyFields.projectTypeId) {
                  const t = projectTypes.find((x) => x.id === val);
                  set(val && t?.categories ? t.categories.map((c) => ({ id: c.id, condition: "new" as const })) : []);
                }
              }}
              mobile={mobile}
              className="@xl:w-full"
            />
            <FieldDescription>Chọn loại hình sẽ điền sẵn thiết bị theo mẫu, bạn chỉnh thêm bên dưới.</FieldDescription>
          </Field>
        )}
      />

      {typeId && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => set(categories.map((c) => ({ id: c.id, condition: "new" as const })))}
              className={FOCUS}
            >
              Chọn tất cả
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => set([])} className={FOCUS}>
              Bỏ chọn tất cả
            </Button>
          </div>
          {[...groups].map(([name, items]) => (
            <fieldset key={name} className="flex min-w-0 flex-col gap-2">
              <legend className="mb-1 text-sm">{name}</legend>
              {items.map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <span className="min-w-0 text-sm">{c.name}</span>
                  <div className="flex items-center gap-4">
                    {(["new", "used"] as const).map((cond) => (
                      <Field key={cond} orientation="horizontal" className="w-auto">
                        <Checkbox
                          id={`${c.id}-${cond}`}
                          checked={has(c.id, cond)}
                          onCheckedChange={(on) => toggle(c.id, cond, !!on)}
                          className={FOCUS}
                        />
                        <FieldLabel htmlFor={`${c.id}-${cond}`} className="font-normal">
                          {cond === "new" ? "Mới" : "Cũ"}
                        </FieldLabel>
                      </Field>
                    ))}
                  </div>
                </div>
              ))}
            </fieldset>
          ))}
        </div>
      )}
    </Pane>
  );
}

/** Nhóm "Dịch vụ liên quan": chọn mảng dịch vụ rồi tick các dịch vụ đã thực hiện. */
export function ProjectServicesPane({
  form,
  isNew,
  services,
}: {
  form: UseFormReturn<ProjectFormValues>;
  isNew: boolean;
  services: ServiceOption[];
}) {
  const mobile = useIsMobile();
  const { control, setValue } = form;
  const line = useWatch({ control, name: "serviceLine" });
  const ids = useWatch({ control, name: "serviceIds" }) ?? [];
  const shown = line ? services.filter((s) => s.line === line) : [];

  return (
    <Pane title="Dịch vụ liên quan" description="Mảng dịch vụ và các dịch vụ đã thực hiện cho dự án này.">
      <Controller
        control={control}
        name="serviceLine"
        render={({ field }) => (
          <Field>
            <FieldLabel htmlFor="mang-dich-vu" className={LABEL}>
              Mảng dịch vụ
            </FieldLabel>
            <FilterSelect
              id="mang-dich-vu"
              label="Mảng dịch vụ"
              items={[
                { value: NONE, label: "Chưa chọn mảng dịch vụ" },
                ...SERVICE_LINE_ORDER.map((l) => ({ value: l, label: SERVICE_LINES[l].label })),
              ]}
              value={field.value || NONE}
              onChange={(v) => {
                field.onChange(v === NONE ? "" : v);
                // Mảng khác có dịch vụ khác: thêm mới hoặc vừa đổi thì bỏ các dịch vụ đã tick.
                if (isNew || form.formState.dirtyFields.serviceLine)
                  setValue("serviceIds", [], { shouldDirty: true });
              }}
              mobile={mobile}
              className="@xl:w-full"
            />
          </Field>
        )}
      />
      {!line ? (
        <FieldDescription>Chọn mảng dịch vụ để hiện danh sách dịch vụ.</FieldDescription>
      ) : (
        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className="sr-only">Dịch vụ thực hiện</legend>
          {shown.map((s) => (
            <Field key={s.id} orientation="horizontal">
              <Checkbox
                id={`dv-${s.id}`}
                checked={ids.includes(s.id)}
                onCheckedChange={(on) =>
                  setValue("serviceIds", on ? [...ids, s.id] : ids.filter((x) => x !== s.id), {
                    shouldDirty: true,
                  })
                }
                className={FOCUS}
              />
              <FieldLabel htmlFor={`dv-${s.id}`} className="font-normal">
                {s.title}
              </FieldLabel>
            </Field>
          ))}
        </fieldset>
      )}
    </Pane>
  );
}
