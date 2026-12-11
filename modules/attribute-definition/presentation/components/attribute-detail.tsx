"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
import { RowDetail } from "@/shared/components/rex/patterns/row-detail";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/rex/ui/alert-dialog";
import { Button } from "@/shared/components/rex/ui/button";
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
import { Textarea } from "@/shared/components/rex/ui/textarea";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { cn } from "@/shared/lib/utils";

import { DATA_TYPE_LABELS, parseOptions } from "../../application/attributeList";
import type { AttributeDataType, AttributeDefinition } from "../../domain/types";
import { createAttributeDefinitionSchema } from "../../domain/validators";
import {
  attachAttributeDefinitionCategoriesAction,
  createAttributeDefinitionAction,
  deleteAttributeDefinitionAction,
  detachAttributeDefinitionCategoryAction,
  updateAttributeDefinitionAction,
} from "../actions";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";

/** Gắn thêm và gỡ bớt danh mục (API tách khỏi tạo/sửa). Trả lỗi đầu tiên gặp phải. */
async function syncCategories(id: string, before: string[], after: string[]) {
  const added = after.filter((c) => !before.includes(c));
  if (added.length > 0) {
    const res = await attachAttributeDefinitionCategoriesAction(id, added);
    if (res.error) return res.error;
  }
  for (const categoryId of before.filter((c) => !after.includes(c))) {
    const res = await detachAttributeDefinitionCategoryAction(id, categoryId);
    if (res.error) return res.error;
  }
  return null;
}

/**
 * Xem và sửa một thuộc tính (thêm mới khi `definition` rỗng) trong khung `RowDetail`.
 * Mã và kiểu dữ liệu chỉ nhập lúc thêm (API không cho đổi).
 */
export function AttributeDetail({
  definition,
  categories,
  closeHref,
  canDelete,
}: {
  definition: AttributeDefinition | null;
  categories: { id: string; name: string }[];
  closeHref: string;
  canDelete: boolean;
}) {
  const router = useRouter();
  const mobile = useIsMobile();
  const [saving, startSaving] = useTransition();
  const initial = {
    name: definition?.name ?? "",
    code: definition?.code ?? "",
    dataType: (definition?.dataType ?? "text") as string,
    groupLabel: definition?.groupLabel ?? "",
    unit: definition?.unit ?? "",
    options: definition?.options.join("\n") ?? "",
    orderIndex: String(definition?.orderIndex ?? 0),
  };
  const [values, setValues] = useState(initial);
  const [categoryIds, setCategoryIds] = useState(definition?.categoryIds ?? []);
  const [isRequired, setRequired] = useState(definition?.isRequired ?? false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isNew = !definition;
  const keys = Object.keys(initial) as (keyof typeof initial)[];
  const dirty =
    isNew ||
    keys.some((k) => values[k] !== initial[k]) ||
    isRequired !== definition.isRequired ||
    [...categoryIds].sort().join() !== [...definition.categoryIds].sort().join();
  const set = (key: keyof typeof initial) => (v: string) => {
    setValues((cur) => ({ ...cur, [key]: v }));
    setErrors((cur) => ({ ...cur, [key]: "" }));
  };
  const hasOptions = values.dataType === "select" || values.dataType === "multiselect";

  function save(close: () => void) {
    const parsed = createAttributeDefinitionSchema.safeParse({
      categoryIds,
      code: values.code.trim(),
      name: values.name.trim(),
      dataType: values.dataType,
      groupLabel: values.groupLabel.trim(),
      unit: values.unit.trim(),
      options: parseOptions(values.options),
      orderIndex: Number(values.orderIndex) || 0,
      isRequired,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] ??= issue.message;
      setErrors(next);
      toast.error(`Chưa lưu được: ${Object.values(next)[0]}`);
      return;
    }
    startSaving(async () => {
      const { categoryIds: selected, code, dataType, ...editable } = parsed.data;
      const res = definition
        ? await updateAttributeDefinitionAction({ id: definition.id, ...editable })
        : await createAttributeDefinitionAction({ code, dataType, ...editable });
      if (res.error || !res.data) return void toast.error(res.error ?? "Chưa lưu được.");
      const linkError = await syncCategories(
        res.data.id,
        definition?.categoryIds ?? [],
        selected,
      );
      if (linkError) toast.error(`Đã lưu thuộc tính nhưng danh mục chưa đổi hết: ${linkError}`);
      else toast.success(isNew ? "Đã thêm thuộc tính." : "Đã lưu thuộc tính.");
      // Thêm mới thì đóng kể cả khi gắn danh mục lỗi, để bấm lại không tạo trùng mã.
      if (isNew) close();
      else router.refresh();
    });
  }

  function remove() {
    if (!definition) return;
    startSaving(async () => {
      const res = await deleteAttributeDefinitionAction(definition.id);
      if (res.error) return void toast.error(res.error);
      setConfirmDelete(false);
      toast.success("Đã xoá thuộc tính.");
      // Danh sách tải lại làm khung này bị gỡ trước khi kịp đóng, nên tự bỏ `?id=`.
      router.replace(closeHref, { scroll: false });
    });
  }

  const actions = (close: () => void) => (
    <>
      {!isNew && canDelete && (
        <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
          <Button
            variant="ghost"
            onClick={() => setConfirmDelete(true)}
            disabled={saving}
            className={cn("mr-auto text-destructive hover:text-destructive", FOCUS)}
          >
            Xoá thuộc tính
          </Button>
          <AlertDialogContent size="sm">
            <AlertDialogHeader>
              <AlertDialogTitle>Xoá thuộc tính “{definition.name}”?</AlertDialogTitle>
              <AlertDialogDescription>
                Thông số này biến khỏi trang của mọi sản phẩm đã nhập nó.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel variant="secondary" className={FOCUS}>
                Giữ lại
              </AlertDialogCancel>
              <Button variant="destructive" onClick={remove} disabled={saving} className={FOCUS}>
                {saving ? "Đang xoá…" : "Xoá thuộc tính"}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      <Button
        variant="secondary"
        onClick={close}
        className={cn(!isNew && canDelete ? "hidden sm:inline-flex" : "flex-1 sm:flex-none", FOCUS)}
      >
        Đóng
      </Button>
      <Button
        onClick={() => save(close)}
        disabled={!dirty || saving}
        className={cn("flex-1 sm:flex-none", FOCUS)}
      >
        {saving ? "Đang lưu…" : isNew ? "Thêm thuộc tính" : "Lưu thay đổi"}
      </Button>
    </>
  );

  const textField = (
    key: "name" | "code" | "groupLabel" | "unit",
    label: string,
    props: React.ComponentProps<typeof Input>,
    hint?: string,
  ) => (
    <Field data-invalid={errors[key] ? true : undefined}>
      <FieldLabel htmlFor={key} className={LABEL}>
        {label}
      </FieldLabel>
      <Input
        id={key}
        value={values[key]}
        onChange={(e) => set(key)(e.target.value)}
        aria-invalid={errors[key] ? true : undefined}
        {...props}
      />
      {errors[key] ? (
        <FieldError>{errors[key]}</FieldError>
      ) : (
        hint && <FieldDescription>{hint}</FieldDescription>
      )}
    </Field>
  );

  return (
    <RowDetail
      title={definition?.name ?? "Thêm thuộc tính"}
      description={definition?.code}
      actions={actions}
      closeHref={closeHref}
    >
      <FieldGroup className="gap-5">
        {textField("name", "Tên thuộc tính", {
          maxLength: 150,
          placeholder: "Ví dụ Công suất làm lạnh",
        })}
        {textField(
          "code",
          "Mã thuộc tính",
          {
            maxLength: 50,
            readOnly: !isNew,
            placeholder: "Ví dụ cong_suat_lanh_btu",
            className: "font-mono",
          },
          isNew ? "Chữ thường, số, gạch dưới. Không đổi được sau khi tạo." : "Không đổi được.",
        )}
        <Field>
          <FieldLabel htmlFor="kieu" className={LABEL}>
            Kiểu dữ liệu
          </FieldLabel>
          {isNew ? (
            <FilterSelect
              id="kieu"
              label="Kiểu dữ liệu"
              items={Object.entries(DATA_TYPE_LABELS).map(([value, label]) => ({ value, label }))}
              value={values.dataType}
              onChange={set("dataType")}
              mobile={mobile}
              className="@xl:w-full"
            />
          ) : (
            <Input id="kieu" readOnly value={DATA_TYPE_LABELS[values.dataType as AttributeDataType]} />
          )}
          <FieldDescription>
            {isNew ? "Không đổi được sau khi tạo." : "Không đổi được."}
          </FieldDescription>
        </Field>
        {values.dataType === "number" &&
          textField("unit", "Đơn vị", { placeholder: "Ví dụ BTU/h, kg, W" })}
        {hasOptions && (
          <Field>
            <FieldLabel htmlFor="gia-tri" className={LABEL}>
              Giá trị được chọn
            </FieldLabel>
            <Textarea
              id="gia-tri"
              value={values.options}
              onChange={(e) => set("options")(e.target.value)}
              placeholder={"R32\nR410A"}
            />
            <FieldDescription>Mỗi dòng một giá trị.</FieldDescription>
          </Field>
        )}
        {textField(
          "groupLabel",
          "Nhóm hiển thị",
          { placeholder: "Ví dụ Dàn lạnh" },
          "Để trống nếu thuộc nhóm chung.",
        )}
        <Field>
          <FieldLabel htmlFor="thu-tu" className={LABEL}>
            Thứ tự hiển thị
          </FieldLabel>
          <Input
            id="thu-tu"
            inputMode="numeric"
            value={values.orderIndex}
            onChange={(e) => set("orderIndex")(e.target.value.replace(/[^\d]/g, ""))}
            className="w-24 font-mono"
          />
        </Field>
        <Field orientation="horizontal">
          <Checkbox id="bat-buoc" checked={isRequired} onCheckedChange={(v) => setRequired(v)} />
          <FieldLabel htmlFor="bat-buoc" className="font-normal">
            Bắt buộc nhập khi thêm sản phẩm
          </FieldLabel>
        </Field>
        <FieldSet>
          <FieldLegend variant="label" className={LABEL}>
            Danh mục
          </FieldLegend>
          <FieldDescription>Không chọn gì là áp dụng cho mọi danh mục.</FieldDescription>
          <FieldGroup data-slot="checkbox-group">
            {categories.map((c) => (
              <Field key={c.id} orientation="horizontal">
                <Checkbox
                  id={`dm-${c.id}`}
                  checked={categoryIds.includes(c.id)}
                  onCheckedChange={(on) =>
                    setCategoryIds((cur) => (on ? [...cur, c.id] : cur.filter((v) => v !== c.id)))
                  }
                />
                <FieldLabel htmlFor={`dm-${c.id}`} className="font-normal">
                  {c.name}
                </FieldLabel>
              </Field>
            ))}
          </FieldGroup>
        </FieldSet>
      </FieldGroup>
    </RowDetail>
  );
}
