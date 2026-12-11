"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller, type FieldErrors, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button, buttonVariants } from "@/shared/components/rex/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { generateSlug } from "@/shared/lib/helpers";
import { cn } from "@/shared/lib/utils";

import {
  type AttrDef,
  attributeIssues,
  pruneAttributeValues,
} from "../../application/productAttributes";
import type { CreateProductInput } from "../../domain";
import { createProductAction } from "../actions";
import {
  type ProductFormValues,
  useProductForm,
} from "../hooks/useProductForm";
import { ProductSpecsPane } from "./product-specs-pane";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";

type Option = { value: string; label: string };

function firstError(errors: FieldErrors): string | null {
  for (const value of Object.values(errors)) {
    if (!value) continue;
    if (typeof value.message === "string" && value.message)
      return value.message;
    const nested = firstError(value as FieldErrors);
    if (nested) return nested;
  }
  return null;
}

const toNumber = (raw: string) => {
  const n = Number(raw);
  return raw.trim() === "" || Number.isNaN(n) ? null : n;
};

/**
 * Thêm sản phẩm: chỉ những gì Go bắt buộc để có một bản nháp (tên, danh mục, hãng, mã model, giá,
 * thông số bắt buộc của danh mục). Tạo xong mở trang sửa để điền ảnh, mô tả, SEO, FAQ rồi gửi duyệt.
 * Đường dẫn tự sinh từ tên; trùng thì database chặn và báo lại.
 */
export function ProductCreateForm({
  categories,
  brands,
  definitions,
}: {
  categories: Option[];
  brands: Option[];
  definitions: AttrDef[];
}) {
  const router = useRouter();
  const mobile = useIsMobile();
  const [pending, startPending] = useTransition();
  const [specChecked, setSpecChecked] = useState(false);
  const { form } = useProductForm("new", () => {});
  const { control, handleSubmit, setValue } = form;

  const [name, categoryId, attributeValues] = useWatch({
    control,
    name: ["name", "categoryId", "attributeValues"],
  });
  const slug = generateSlug(name ?? "");
  const specErrors = specChecked
    ? attributeIssues(definitions, categoryId ?? "", attributeValues ?? [])
    : {};

  const create = handleSubmit(
    (values: ProductFormValues) => {
      const issues = attributeIssues(
        definitions,
        values.categoryId,
        values.attributeValues ?? [],
      );
      if (Object.keys(issues).length > 0) {
        setSpecChecked(true);
        document.getElementById("thong-so")?.scrollIntoView({ block: "start" });
        return void toast.error(`Chưa tạo được: ${Object.values(issues)[0]}.`);
      }
      startPending(async () => {
        const payload = JSON.parse(
          JSON.stringify({
            ...values,
            slug: generateSlug(values.name),
            attributeValues: pruneAttributeValues(
              definitions,
              values.categoryId,
              values.attributeValues ?? [],
            ),
          }),
        ) as CreateProductInput;
        const res = await createProductAction(payload);
        if (res.error || !res.data) {
          toast.error(`Chưa tạo được: ${res.error ?? "lỗi không rõ"}`);
          return;
        }
        toast.success("Đã tạo bản nháp. Điền tiếp ảnh, mô tả rồi gửi duyệt.");
        router.push(`/admin/products/${res.data.id}`);
      });
    },
    (errors) =>
      toast.error(
        `Chưa tạo được: ${firstError(errors) ?? "còn ô chưa hợp lệ"}.`,
      ),
  );

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex flex-col gap-2 px-3 pt-2 pb-3">
        <Link
          href="/admin/products"
          className={cn(
            buttonVariants({ variant: "ghost", size: "sm" }),
            "-ml-2 w-fit text-muted-foreground",
            FOCUS,
          )}
        >
          <ArrowLeftIcon aria-hidden />
          Sản phẩm
        </Link>
        <h1 className="text-3xl font-normal tracking-tight">Thêm sản phẩm</h1>
        <p className="text-sm text-muted-foreground">
          Điền phần bắt buộc để tạo bản nháp. Ảnh, mô tả, SEO, câu hỏi điền ở
          bước sau.
        </p>
      </div>

      <form
        onSubmit={create}
        noValidate
        className="flex min-w-0 flex-col gap-1.5"
      >
        <Pane title="Thông tin chính" description="Tên và nhóm hàng.">
          <FieldGroup className="gap-5">
            <Controller
              control={control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid || undefined}>
                  <FieldLabel htmlFor="ten" className={LABEL}>
                    Tên sản phẩm
                  </FieldLabel>
                  <Input
                    id="ten"
                    {...field}
                    onChange={(e) => {
                      field.onChange(e);
                      setValue("slug", generateSlug(e.target.value));
                    }}
                    maxLength={200}
                    autoComplete="off"
                    className={FOCUS}
                    aria-invalid={fieldState.invalid || undefined}
                  />
                  {fieldState.error ? (
                    <FieldError>{fieldState.error.message}</FieldError>
                  ) : (
                    <FieldDescription className="[overflow-wrap:anywhere]">
                      Theo chuẩn đặt tên: loại máy, hãng, công suất, mã model.
                      {slug && ` Đường dẫn: /san-pham/${slug}`}
                    </FieldDescription>
                  )}
                </Field>
              )}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Controller
                control={control}
                name="categoryId"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="danh-muc" className={LABEL}>
                      Danh mục
                    </FieldLabel>
                    <FilterSelect
                      id="danh-muc"
                      label="Danh mục"
                      items={categories}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Chọn danh mục"
                      invalid={fieldState.invalid}
                      mobile={mobile}
                      className={cn("@xl:w-full", FOCUS)}
                    />
                    {fieldState.error && (
                      <FieldError>Chọn danh mục.</FieldError>
                    )}
                  </Field>
                )}
              />
              <Controller
                control={control}
                name="brandId"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="hang" className={LABEL}>
                      Hãng
                    </FieldLabel>
                    <FilterSelect
                      id="hang"
                      label="Hãng"
                      items={brands}
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Chọn hãng"
                      invalid={fieldState.invalid}
                      mobile={mobile}
                      className={cn("@xl:w-full", FOCUS)}
                    />
                    {fieldState.error && <FieldError>Chọn hãng.</FieldError>}
                  </Field>
                )}
              />
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Controller
                control={control}
                name="variants.0.mpn"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="mpn" className={LABEL}>
                      Mã model (MPN)
                    </FieldLabel>
                    <Input
                      id="mpn"
                      {...field}
                      autoComplete="off"
                      className={cn("font-mono", FOCUS)}
                      aria-invalid={fieldState.invalid || undefined}
                    />
                    {fieldState.error ? (
                      <FieldError>Nhập mã model.</FieldError>
                    ) : (
                      <FieldDescription>
                        Mã của hãng, ví dụ FTKB25ZVMV.
                      </FieldDescription>
                    )}
                  </Field>
                )}
              />
              <Controller
                control={control}
                name="variants.0.originalPrice"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="gia" className={LABEL}>
                      Giá (₫)
                    </FieldLabel>
                    <Input
                      id="gia"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      step={1000}
                      name={field.name}
                      ref={field.ref}
                      onBlur={field.onBlur}
                      value={field.value || ""}
                      onChange={(e) =>
                        field.onChange(toNumber(e.target.value) ?? 0)
                      }
                      className={cn("tabular-nums", FOCUS)}
                      aria-invalid={fieldState.invalid || undefined}
                    />
                    {fieldState.error ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : (
                      <FieldDescription>
                        Để trống nếu chưa có giá (hiện “Liên hệ”).
                      </FieldDescription>
                    )}
                  </Field>
                )}
              />
            </div>
          </FieldGroup>
        </Pane>

        {categoryId && (
          <ProductSpecsPane
            form={form}
            definitions={definitions}
            errors={specErrors}
            mobile={mobile}
          />
        )}

        <div className="sticky bottom-0 z-10 -mx-1.5 -mb-1.5 flex flex-wrap items-center justify-end gap-2 bg-background p-3 lg:static lg:mx-0 lg:mb-0 lg:rounded-xl lg:bg-card lg:p-6">
          <Link
            href="/admin/products"
            className={cn(buttonVariants({ variant: "secondary" }), FOCUS)}
          >
            Huỷ
          </Link>
          <Button type="submit" disabled={pending} className={FOCUS}>
            {pending ? "Đang tạo…" : "Tạo bản nháp"}
          </Button>
        </div>
      </form>
    </div>
  );
}
