"use client";

import { ArrowLeftIcon, ExternalLinkIcon, ImagePlusIcon, Trash2Icon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";

import { CharCounter } from "@/shared/components/rex/patterns/char-counter";
import { FilterSelect } from "@/shared/components/rex/patterns/filter-select";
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
import { Button, buttonVariants } from "@/shared/components/rex/ui/button";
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
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { Textarea } from "@/shared/components/rex/ui/textarea";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { uploadImageFile } from "@/shared/lib/upload-image";
import { cn } from "@/shared/lib/utils";

import type { HpPage } from "../../domain";
import { deleteHpPageAction } from "../actions";
import { useHpPageForm } from "../hooks/useHpPageForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";
/** Giá trị đại diện cho "không lọc theo thuộc tính" (ô chọn không có giá trị rỗng). */
const NO_ATTRIBUTE = "__none__";

export interface HpPageOptions {
  /** Chỉ thuộc tính chọn một/nhiều: chỉ loại này có danh sách giá trị cố định để khớp. */
  attributes: { code: string; name: string; options: string[] }[];
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
}

/** Nhóm ô tích: chọn nhiều giá trị độc lập (luật chon-component). */
function CheckGroup({
  idPrefix,
  legend,
  hint,
  items,
  value,
  onChange,
}: {
  idPrefix: string;
  legend: string;
  hint?: string;
  items: { id: string; name: string }[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  return (
    <FieldSet>
      <FieldLegend variant="label" className={LABEL}>
        {legend}
      </FieldLegend>
      {hint && <FieldDescription>{hint}</FieldDescription>}
      <FieldGroup data-slot="checkbox-group" className="gap-3 @md:grid @md:grid-cols-2">
        {items.map((it) => (
          <Field key={it.id} orientation="horizontal">
            <Checkbox
              id={`${idPrefix}-${it.id}`}
              checked={value.includes(it.id)}
              onCheckedChange={(on) =>
                onChange(on ? [...value, it.id] : value.filter((v) => v !== it.id))
              }
            />
            <FieldLabel htmlFor={`${idPrefix}-${it.id}`} className="font-normal">
              {it.name}
            </FieldLabel>
          </Field>
        ))}
      </FieldGroup>
    </FieldSet>
  );
}

/**
 * Trang thêm/sửa trang công suất (khuôn Biểu mẫu chi tiết). Máy tính: cột phải dính (Lưu, xem trên web, xoá).
 * Điện thoại: một cột, thanh Lưu dính dưới.
 * Đường dẫn chỉ nhập lúc thêm; khi sửa chỉ đọc vì đổi đường dẫn phải kèm chuyển hướng (bảng `urls`).
 */
export function HpPageEditor({
  page,
  options,
  canDelete,
}: {
  page: HpPage | null;
  options: HpPageOptions;
  canDelete: boolean;
}) {
  const router = useRouter();
  const mobile = useIsMobile();
  const [removing, startRemoving] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const { form, saveMutation, handleUpload, uploading, onNameChange } = useHpPageForm(
    page ?? "new",
    // Thêm xong về danh sách; sửa xong tải lại trang để dựng form theo dữ liệu đã lưu.
    () => (page ? router.refresh() : router.push("/admin/hp-pages")),
  );
  const { control, formState, handleSubmit, reset, setValue, watch } = form;
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = formState.isDirty;
  const saving = saveMutation.isPending;
  const busy = saving || removing || uploading;

  const attributeCode = watch("attributeCode");
  const attribute = options.attributes.find((a) => a.code === attributeCode);

  const save = handleSubmit(
    (values) => saveMutation.mutate(values),
    (errors) =>
      toast.error(
        `Chưa lưu được: ${Object.values(errors)[0]?.message ?? "còn ô chưa hợp lệ"}.`,
      ),
  );

  function remove() {
    if (!page) return;
    startRemoving(async () => {
      const res = await deleteHpPageAction(page.id);
      if (res.error) return void toast.error(res.error);
      toast.success("Đã xoá trang công suất.");
      router.push("/admin/hp-pages");
    });
  }

  const note = !dirty
    ? "Chưa có thay đổi."
    : page
      ? "Có thay đổi chưa lưu. Lưu là lên website ngay."
      : "Chưa lưu. Thêm xong là lên website ngay.";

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
        {saving ? "Đang lưu…" : page ? "Lưu thay đổi" : "Thêm trang"}
      </Button>
    </>
  );

  const attributeItems = [
    { value: NO_ATTRIBUTE, label: "Không lọc theo thuộc tính" },
    ...options.attributes.map((a) => ({ value: a.code, label: `${a.name} (${a.code})` })),
  ];

  return (
    <>
      <div className="flex flex-col gap-2 px-3 pt-2 pb-3">
        <Link
          href="/admin/hp-pages"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3 w-fit", FOCUS)}
        >
          <ArrowLeftIcon aria-hidden />
          Trang công suất
        </Link>
        <h1 className="text-3xl font-normal tracking-tight text-pretty">
          {page?.name ?? "Thêm trang công suất"}
        </h1>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5 lg:flex-row lg:items-start">
        <form onSubmit={save} noValidate className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Pane title="Thông tin chính" description="Tên, ảnh và vị trí trên website.">
            <FieldGroup className="gap-5">
              <Controller
                control={control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="ten" className={LABEL}>
                      Tên trang
                    </FieldLabel>
                    <Input
                      id="ten"
                      {...field}
                      maxLength={100}
                      placeholder="Ví dụ: Máy lạnh 1HP"
                      onChange={(e) => {
                        // Thêm mới: đường dẫn chạy theo tên. Đang sửa: giữ nguyên đường dẫn.
                        if (!page) onNameChange(e.target.value);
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
                name="slug"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="duong-dan" className={LABEL}>
                      Đường dẫn
                    </FieldLabel>
                    <Input
                      id="duong-dan"
                      {...field}
                      readOnly={!!page}
                      maxLength={100}
                      aria-invalid={fieldState.invalid || undefined}
                      className={cn("font-mono", page && "text-muted-foreground", FOCUS)}
                    />
                    {fieldState.error ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : (
                      <FieldDescription className="[overflow-wrap:anywhere]">
                        Trang trên website: /san-pham/{field.value || "…"}
                        {page && ". Không đổi được ở đây."}
                      </FieldDescription>
                    )}
                  </Field>
                )}
              />
              <Controller
                control={control}
                name="imageUrl"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="anh" className={LABEL}>
                      Ảnh đại diện
                    </FieldLabel>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                        {field.value ? (
                          <Image
                            src={field.value}
                            alt="Ảnh hiện tại"
                            width={80}
                            height={80}
                            sizes="80px"
                            className="size-20 object-contain p-2"
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">Chưa có</span>
                        )}
                      </span>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        tabIndex={-1}
                        aria-label="Chọn ảnh đại diện"
                        onChange={async (e) => {
                          const input = e.target;
                          await handleUpload(e);
                          // handleUpload không đánh dấu form đã sửa nên Lưu còn khoá.
                          setValue("imageUrl", form.getValues("imageUrl"), { shouldDirty: true });
                          input.value = "";
                        }}
                      />
                      <Button
                        id="anh"
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={uploading}
                        onClick={() => fileRef.current?.click()}
                        className={FOCUS}
                      >
                        {uploading ? <Spinner /> : <ImagePlusIcon aria-hidden />}
                        {uploading ? "Đang tải…" : field.value ? "Đổi ảnh" : "Tải ảnh"}
                      </Button>
                      {field.value && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => field.onChange("")}
                          className={FOCUS}
                        >
                          <Trash2Icon aria-hidden />
                          Bỏ
                        </Button>
                      )}
                    </div>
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
                      inputMode="numeric"
                      value={String(field.value ?? 0)}
                      onChange={(e) =>
                        field.onChange(Number(e.target.value.replace(/[^\d]/g, "")))
                      }
                      className={cn("w-24 font-mono", FOCUS)}
                    />
                    <FieldDescription>Số nhỏ đứng trước.</FieldDescription>
                  </Field>
                )}
              />
            </FieldGroup>
          </Pane>

          <Pane
            title="Điều kiện lọc"
            description="Các điều kiện kết hợp với nhau (và). Chọn ít nhất một. Ví dụ “Máy lạnh Daikin”: chọn các danh mục máy lạnh và thương hiệu Daikin, không cần thuộc tính."
          >
            <FieldGroup className="gap-6">
              <Field>
                <FieldLabel htmlFor="thuoc-tinh" className={LABEL}>
                  Thuộc tính (tuỳ chọn)
                </FieldLabel>
                <FilterSelect
                  id="thuoc-tinh"
                  label="Thuộc tính lọc"
                  items={attributeItems}
                  value={attributeCode ?? NO_ATTRIBUTE}
                  mobile={mobile}
                  className="@xl:w-full"
                  onChange={(code) => {
                    setValue("attributeCode", code === NO_ATTRIBUTE ? null : code, {
                      shouldDirty: true,
                    });
                    // Giá trị cũ thuộc danh sách của thuộc tính trước: bỏ hết.
                    setValue("attributeValues", [], { shouldDirty: true });
                  }}
                />
              </Field>

              {attributeCode && (
                <Controller
                  control={control}
                  name="attributeValues"
                  render={({ field }) => (
                    <CheckGroup
                      idPrefix="gt"
                      legend="Giá trị thuộc tính"
                      hint="Chọn nhiều giá trị để gộp vào một trang (ví dụ “1 HP” và “1.5 HP”)."
                      items={(attribute?.options ?? []).map((o) => ({ id: o, name: o }))}
                      value={field.value}
                      onChange={field.onChange}
                    />
                  )}
                />
              )}

              <Controller
                control={control}
                name="categoryIds"
                render={({ field }) => (
                  <CheckGroup
                    idPrefix="dm"
                    legend="Danh mục (tuỳ chọn)"
                    hint="Chọn nhiều danh mục con để gộp cả nhóm."
                    items={options.categories}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />

              <Controller
                control={control}
                name="brandIds"
                render={({ field }) => (
                  <CheckGroup
                    idPrefix="th"
                    legend="Thương hiệu (tuỳ chọn)"
                    items={options.brands}
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />

              {formState.errors.attributeValues && (
                <FieldError>{formState.errors.attributeValues.message}</FieldError>
              )}
            </FieldGroup>
          </Pane>

          <Pane
            title="SEO"
            description="Cách trang hiện trên Google. Để trống thì dùng tên trang. Nên nhắc cả “HP” và “ngựa”."
          >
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

          <Pane title="Bài viết" description="Hiện ở cuối danh sách sản phẩm.">
            <Controller
              control={control}
              name="content"
              render={({ field }) => (
                <RichTextField
                  label="Bài viết của trang"
                  value={field.value}
                  onChange={field.onChange}
                  uploadImage={(file) => uploadImageFile(file, "hp-pages", file.name)}
                  placeholder="Viết bài tối ưu SEO cho trang…"
                />
              )}
            />
          </Pane>
        </form>

        {/* Điện thoại: cột này xuống cuối trang, chỉ còn xem trên web và xoá. */}
        <aside className="flex shrink-0 flex-col gap-1.5 lg:sticky lg:top-3 lg:w-72">
          <div className="hidden flex-col gap-4 rounded-xl bg-card p-6 lg:flex">
            {/* Giữ sẵn 3 dòng (câu dài nhất) để nút Lưu không nhảy khi vừa sửa. */}
            <p className="min-h-15 text-sm text-muted-foreground" aria-live="polite">
              {note}
            </p>
            <div className="flex gap-2">{saveButtons}</div>
          </div>
          {page && (
            <div className="flex flex-col gap-2 rounded-xl bg-card p-6">
              <a
                href={`/san-pham/${page.slug}`}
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
                  Xoá trang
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
            <AlertDialogTitle>Xoá trang “{page?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>Trang biến mất khỏi website ngay.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="secondary" className={FOCUS}>
              Giữ lại
            </AlertDialogCancel>
            <Button variant="destructive" onClick={remove} disabled={removing} className={FOCUS}>
              {removing ? "Đang xoá…" : "Xoá trang"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
