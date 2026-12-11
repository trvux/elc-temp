"use client";

import { ArrowLeftIcon, ExternalLinkIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";


import { ProductFaqPane } from "@/modules/faq/presentation/components/product-faq-pane";
import { CharCounter } from "@/shared/components/rex/patterns/char-counter";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { RichTextField } from "@/shared/components/rex/patterns/rich-text-field";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/rex/ui/alert-dialog";
import { Badge } from "@/shared/components/rex/ui/badge";
import { Button, buttonVariants } from "@/shared/components/rex/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { NativeSelect, NativeSelectOption } from "@/shared/components/rex/ui/native-select";
import { Switch } from "@/shared/components/rex/ui/switch";
import { Textarea } from "@/shared/components/rex/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/shared/components/rex/ui/toggle-group";
import { generateSlug } from "@/shared/lib/helpers";
import { uploadImageFile } from "@/shared/lib/upload-image";
import { cn } from "@/shared/lib/utils";

import { SERVICE_LINE_ORDER, SERVICE_LINES, type ServiceLine } from "../../domain/line";
import type { ServiceWithRelations } from "../../domain/types";
import { deleteServiceAction } from "../actions";
import { useServiceEditForm } from "../hooks/useServiceEditForm";
import { ServiceBriefPane } from "./service-brief-pane";
import { type CategoryOption, ServiceCategoriesPane } from "./service-categories-pane";
import { ServiceImagePane } from "./service-image-pane";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";
const ALIGNS = [
  { value: "left", label: "Trái" },
  { value: "center", label: "Giữa" },
  { value: "right", label: "Phải" },
];

/**
 * Trang thêm/sửa dịch vụ (khuôn Biểu mẫu chi tiết). Máy tính: cột phải dính (Lưu, xem trên web, xoá).
 * Điện thoại: một cột, thanh Lưu dính dưới.
 * Đường dẫn chỉ nhập lúc thêm; khi sửa chỉ đọc vì đổi đường dẫn phải kèm chuyển hướng (bảng `urls`).
 */
export function ServiceEditor({
  service,
  canDelete,
  categories,
}: {
  service: ServiceWithRelations | null;
  canDelete: boolean;
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [removing, startRemoving] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const [labelInput, setLabelInput] = useState("");
  const isNew = !service;
  const { form, saveMutation } = useServiceEditForm(service, () =>
    // Thêm xong về danh sách; sửa xong tải lại trang để dựng form theo dữ liệu đã lưu.
    service ? router.refresh() : router.push("/admin/services"),
  );
  const { control, formState, handleSubmit, reset, setValue, watch } = form;
  const dirty = formState.isDirty;
  const saving = saveMutation.isPending;
  const busy = saving || removing;
  const slug = watch("slug");
  const labels = watch("labels") ?? [];

  const save = handleSubmit(
    (values) => saveMutation.mutate(values),
    (errors) =>
      toast.error(`Chưa lưu được: ${Object.values(errors)[0]?.message ?? "còn ô chưa hợp lệ"}.`),
  );

  function remove() {
    if (!service) return;
    startRemoving(async () => {
      const res = await deleteServiceAction(service.id);
      if (res.error) return void toast.error(res.error);
      toast.success("Đã xoá dịch vụ.");
      router.push("/admin/services");
    });
  }

  function addLabel() {
    const label = labelInput.trim();
    if (!label) return;
    if (!labels.includes(label)) setValue("labels", [...labels, label], { shouldDirty: true });
    setLabelInput("");
  }

  const note = !dirty
    ? "Chưa có thay đổi."
    : service
      ? "Có thay đổi chưa lưu. Lưu là lên website ngay."
      : "Chưa lưu. Thêm xong là lên website ngay nếu bật hiển thị.";

  const saveButtons = (
    <>
      <Button
        variant="secondary"
        onClick={() => reset()}
        disabled={!dirty || busy}
        className={cn("flex-1 lg:flex-none", FOCUS)}
      >
        Bỏ thay đổi
      </Button>
      <Button onClick={save} disabled={!dirty || busy} className={cn("flex-1", FOCUS)}>
        {saving ? "Đang lưu…" : service ? "Lưu thay đổi" : "Thêm dịch vụ"}
      </Button>
    </>
  );

  return (
    <>
      <div className="flex flex-col gap-2 px-3 pt-2 pb-3">
        <Link
          href="/admin/services"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3 w-fit", FOCUS)}
        >
          <ArrowLeftIcon aria-hidden />
          Dịch vụ
        </Link>
        <h1 className="text-3xl font-normal tracking-tight text-pretty">
          {service?.title ?? "Thêm dịch vụ"}
        </h1>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5 lg:flex-row lg:items-start">
        <div className="@container flex min-w-0 flex-1 flex-col gap-1.5">
          <form onSubmit={save} noValidate className="flex min-w-0 flex-col gap-1.5">
            <Pane title="Thông tin chính" description="Tên, đường dẫn, mảng dịch vụ và hiển thị trên website.">
              <FieldGroup className="gap-5">
                <Controller
                  control={control}
                  name="title"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid || undefined}>
                      <FieldLabel htmlFor="ten" className={LABEL}>
                        Tên dịch vụ
                      </FieldLabel>
                      <Input
                        id="ten"
                        {...field}
                        placeholder="VD: Thi công lắp đặt máy lạnh"
                        onChange={(e) => {
                          // Thêm mới: đường dẫn chạy theo tên. Đang sửa: giữ nguyên đường dẫn.
                          if (isNew) setValue("slug", generateSlug(e.target.value), { shouldDirty: true });
                          field.onChange(e);
                        }}
                        aria-invalid={fieldState.invalid || undefined}
                        className={FOCUS}
                      />
                      {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                    </Field>
                  )}
                />
                <Controller
                  control={control}
                  name="titleAlign"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel className={LABEL}>Căn tiêu đề trên trang dịch vụ</FieldLabel>
                      <ToggleGroup
                        aria-label="Căn tiêu đề"
                        value={[field.value]}
                        onValueChange={(v: string[]) => v[0] && field.onChange(v[0])}
                        spacing={2}
                        className="flex-wrap"
                      >
                        {ALIGNS.map((a) => (
                          <ToggleGroupItem
                            key={a.value}
                            value={a.value}
                            size="sm"
                            className={cn(
                              "h-8 rounded-full px-3.5 font-normal aria-pressed:bg-primary aria-pressed:text-primary-foreground",
                              FOCUS,
                            )}
                          >
                            {a.label}
                          </ToggleGroupItem>
                        ))}
                      </ToggleGroup>
                    </Field>
                  )}
                />
                <Controller
                  control={control}
                  name="slug"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid || undefined}>
                      <FieldLabel htmlFor="duong-dan" className={LABEL}>
                        Đường dẫn
                      </FieldLabel>
                      <Input
                        id="duong-dan"
                        {...field}
                        readOnly={!isNew}
                        aria-invalid={fieldState.invalid || undefined}
                        className={cn("font-mono", !isNew && "text-muted-foreground", FOCUS)}
                      />
                      {fieldState.error ? (
                        <FieldError>{fieldState.error.message}</FieldError>
                      ) : (
                        <FieldDescription className="[overflow-wrap:anywhere]">
                          Trang dịch vụ: /dich-vu/{field.value || "…"}
                          {!isNew && ". Không đổi được ở đây."}
                        </FieldDescription>
                      )}
                    </Field>
                  )}
                />
                <Controller
                  control={control}
                  name="line"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor="mang" className={LABEL}>
                        Mảng dịch vụ
                      </FieldLabel>
                      <NativeSelect
                        id="mang"
                        value={field.value}
                        onChange={(e) => field.onChange(e.target.value as ServiceLine)}
                        className="w-full rounded-md @xl:w-72 has-[select:focus-visible]:outline-2 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-solid has-[select:focus-visible]:outline-focus"
                      >
                        {SERVICE_LINE_ORDER.map((l) => (
                          <NativeSelectOption key={l} value={l}>
                            {SERVICE_LINES[l].label}
                          </NativeSelectOption>
                        ))}
                      </NativeSelect>
                      <FieldDescription>
                        Quyết định mục trên trang Dịch vụ, chữ trên nút và lời mở đầu tin nhắn Zalo.
                      </FieldDescription>
                    </Field>
                  )}
                />
                <Controller
                  control={control}
                  name="description"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor="mo-ta" className={LABEL}>
                        Mô tả ngắn
                      </FieldLabel>
                      <Textarea
                        id="mo-ta"
                        {...field}
                        value={field.value ?? ""}
                        rows={3}
                        placeholder="Vài dòng mô tả dịch vụ, hiện trên thẻ dịch vụ."
                        className={FOCUS}
                      />
                    </Field>
                  )}
                />
                <Controller
                  control={control}
                  name="orderIndex"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor="thu-tu" className={LABEL}>
                        Thứ tự
                      </FieldLabel>
                      <Input
                        id="thu-tu"
                        type="number"
                        step={1}
                        value={String(field.value ?? 0)}
                        // Dịch vụ cũ có thứ tự âm (-3) để đứng đầu: giữ được dấu trừ.
                        onChange={(e) => field.onChange(Math.trunc(Number(e.target.value)) || 0)}
                        className={cn("w-28 font-mono", FOCUS)}
                      />
                      <FieldDescription>Số nhỏ đứng trước.</FieldDescription>
                    </Field>
                  )}
                />
                <Controller
                  control={control}
                  name="isPublished"
                  render={({ field }) => (
                    <Field orientation="horizontal">
                      <FieldContent>
                        <FieldLabel htmlFor="hien-thi" className="font-normal">
                          Hiển thị trên website
                        </FieldLabel>
                        <FieldDescription>
                          Tắt thì dịch vụ ẩn khỏi khách. Công khai cần ảnh có mô tả và chú thích.
                        </FieldDescription>
                      </FieldContent>
                      <Switch
                        id="hien-thi"
                        checked={!!field.value}
                        onCheckedChange={field.onChange}
                        className={FOCUS}
                      />
                    </Field>
                  )}
                />
              </FieldGroup>
            </Pane>

            <Pane title="Nhãn" description="Chữ ngắn hiện trên thẻ dịch vụ, ví dụ: Bảo hành 1 năm, Khảo sát miễn phí.">
              <div className="flex gap-2">
                <Input
                  value={labelInput}
                  onChange={(e) => setLabelInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addLabel();
                    }
                  }}
                  placeholder="Nhập nhãn rồi bấm Thêm"
                  aria-label="Nhãn mới"
                  maxLength={60}
                  className={FOCUS}
                />
                <Button type="button" variant="secondary" onClick={addLabel} className={FOCUS}>
                  Thêm
                </Button>
              </div>
              {labels.length === 0 ? (
                <FieldDescription>Chưa có nhãn.</FieldDescription>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {labels.map((l) => (
                    <li key={l}>
                      <Badge variant="secondary" className="gap-1 pr-1 font-normal">
                        {l}
                        <button
                          type="button"
                          aria-label={`Bỏ nhãn ${l}`}
                          onClick={() =>
                            setValue(
                              "labels",
                              labels.filter((x) => x !== l),
                              { shouldDirty: true },
                            )
                          }
                          className={cn("flex size-5 items-center justify-center rounded-full", FOCUS)}
                        >
                          <XIcon className="size-3" aria-hidden />
                        </button>
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Pane>

            <ServiceImagePane control={control} />
            <ServiceBriefPane control={control} />
            <ServiceCategoriesPane control={control} categories={categories} />

            <Pane title="SEO" description="Cách trang dịch vụ hiện trên Google. Để trống thì dùng tên dịch vụ.">
              <FieldGroup className="gap-5">
                {(
                  [
                    { name: "metaTitle", id: "seo-tieu-de", label: "Tiêu đề SEO", max: 70, As: Input },
                    { name: "metaDescription", id: "seo-mo-ta", label: "Mô tả SEO", max: 160, As: Textarea },
                  ] as const
                ).map(({ name, id, label, max, As }) => (
                  <Controller
                    key={name}
                    control={control}
                    name={name}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid || undefined}>
                        <div className="flex items-baseline justify-between gap-2">
                          <FieldLabel htmlFor={id} className={LABEL}>
                            {label}
                          </FieldLabel>
                          <CharCounter text={field.value ?? ""} max={max} />
                        </div>
                        <As
                          id={id}
                          {...field}
                          value={field.value ?? ""}
                          aria-invalid={fieldState.invalid || undefined}
                          className={FOCUS}
                        />
                        {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                      </Field>
                    )}
                  />
                ))}
              </FieldGroup>
            </Pane>

            <Pane title="Nội dung" description="Bài viết chi tiết về dịch vụ.">
              <Controller
                control={control}
                name="content"
                render={({ field }) => (
                  <RichTextField
                    label="Nội dung chi tiết dịch vụ"
                    value={field.value}
                    onChange={(v) => setValue("content", v, { shouldDirty: true, shouldValidate: true })}
                    uploadImage={(file) => uploadImageFile(file, "services", file.name)}
                    placeholder="Viết nội dung chi tiết dịch vụ…"
                  />
                )}
              />
            </Pane>
          </form>

          {/* FAQ lưu riêng ở API của nó nên cần id thật: chỉ có khi sửa dịch vụ đã tồn tại. */}
          {service && (
            <ProductFaqPane
              productId={service.id}
              ownerType="service"
              where="trang dịch vụ"
              canDelete={canDelete}
            />
          )}
        </div>

        {/* Điện thoại: cột này xuống cuối trang, chỉ còn xem trên web và xoá. */}
        <aside className="flex shrink-0 flex-col gap-1.5 lg:sticky lg:top-3 lg:w-72">
          <div className="hidden flex-col gap-4 rounded-xl bg-card p-6 lg:flex">
            {/* Giữ sẵn 3 dòng (câu dài nhất) để nút Lưu không nhảy khi vừa sửa. */}
            <p className="min-h-15 text-sm text-muted-foreground" aria-live="polite">
              {note}
            </p>
            <div className="flex gap-2">{saveButtons}</div>
          </div>
          {service && (
            <div className="flex flex-col gap-2 rounded-xl bg-card p-6">
              <a
                href={`/dich-vu/${slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "secondary" }), "w-full", FOCUS)}
              >
                <ExternalLinkIcon aria-hidden />
                Xem trên website
              </a>
              {canDelete && (
                <Button
                  variant="ghost"
                  onClick={() => setConfirm(true)}
                  disabled={busy}
                  className={cn("w-full text-destructive hover:text-destructive", FOCUS)}
                >
                  Xoá dịch vụ
                </Button>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Điện thoại: thanh Lưu dính dưới, luôn ở đó (không nhảy bố cục khi vừa sửa). */}
      <div className="sticky bottom-0 z-10 -mx-1.5 -mb-1.5 flex flex-col gap-2 bg-background p-3 lg:hidden">
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {note}
        </p>
        <div className="flex gap-2">{saveButtons}</div>
      </div>

      <AlertDialog open={confirm} onOpenChange={setConfirm}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Xoá dịch vụ “{service?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>Trang dịch vụ biến mất khỏi website ngay.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="secondary" className={FOCUS}>
              Giữ lại
            </AlertDialogCancel>
            <Button variant="destructive" onClick={remove} disabled={removing} className={FOCUS}>
              {removing ? "Đang xoá…" : "Xoá dịch vụ"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
