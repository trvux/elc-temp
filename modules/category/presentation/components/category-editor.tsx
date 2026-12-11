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
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { Switch } from "@/shared/components/rex/ui/switch";
import { Textarea } from "@/shared/components/rex/ui/textarea";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import { uploadImageFile } from "@/shared/lib/upload-image";
import { cn } from "@/shared/lib/utils";

import { NO_GROUP } from "../../application/categoryList";
import type { CategoryWithGroup } from "../../domain/types";
import { deleteCategoryAction } from "../actions";
import { useCategoryForm } from "../hooks/useCategoryForm";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";

/** Câu cảnh báo trong hộp xoá; null: không đếm được. */
function linkedNote(linked: { products: number; projects: number } | null) {
  if (!linked) return "Sản phẩm và dự án đang liên kết sẽ bị gỡ khỏi danh mục.";
  if (!linked.products && !linked.projects) return "Không có sản phẩm hay dự án nào đang liên kết.";
  return `Đang liên kết ${linked.products} sản phẩm và ${linked.projects} dự án; các liên kết này bị gỡ.`;
}

/**
 * Trang thêm/sửa danh mục (khuôn Biểu mẫu chi tiết). Máy tính: cột phải dính (Lưu, xem trên web, xoá).
 * Điện thoại: một cột, thanh Lưu dính dưới.
 * Đường dẫn chỉ nhập lúc thêm; khi sửa chỉ đọc vì đổi đường dẫn phải kèm chuyển hướng (bảng `urls`).
 */
export function CategoryEditor({
  category,
  groups,
  canDelete,
  linked,
}: {
  category: CategoryWithGroup | null;
  groups: { value: string; label: string }[];
  canDelete: boolean;
  linked: { products: number; projects: number } | null;
}) {
  const mobile = useIsMobile();
  const router = useRouter();
  const [removing, startRemoving] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const { form, saveMutation, handleUpload, uploading, onNameChange } = useCategoryForm(
    category ?? "new",
    // Thêm xong về danh sách; sửa xong tải lại trang để dựng form theo dữ liệu đã lưu.
    () => (category ? router.refresh() : router.push("/admin/categories")),
  );
  const { control, formState, handleSubmit, reset, setValue } = form;
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = formState.isDirty;
  const saving = saveMutation.isPending;
  const busy = saving || removing || uploading;

  const save = handleSubmit(
    (values) => saveMutation.mutate(values),
    (errors) =>
      toast.error(
        `Chưa lưu được: ${Object.values(errors)[0]?.message ?? "còn ô chưa hợp lệ"}.`,
      ),
  );

  function remove() {
    if (!category) return;
    startRemoving(async () => {
      const res = await deleteCategoryAction(category.id);
      if (res.error) return void toast.error(res.error);
      toast.success("Đã xoá danh mục.");
      router.push("/admin/categories");
    });
  }

  const note = !dirty
    ? "Chưa có thay đổi."
    : category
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
        {saving ? "Đang lưu…" : category ? "Lưu thay đổi" : "Thêm danh mục"}
      </Button>
    </>
  );

  return (
    <>
      <div className="flex flex-col gap-2 px-3 pt-2 pb-3">
        <Link
          href="/admin/categories"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3 w-fit", FOCUS)}
        >
          <ArrowLeftIcon aria-hidden />
          Danh mục
        </Link>
        <h1 className="text-3xl font-normal tracking-tight text-pretty">
          {category?.name ?? "Thêm danh mục"}
        </h1>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5 lg:flex-row lg:items-start">
        <form onSubmit={save} noValidate className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Pane title="Thông tin chính" description="Tên, nhóm, ảnh và vị trí trên website.">
            <FieldGroup className="gap-5">
              <Controller
                control={control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="ten" className={LABEL}>
                      Tên danh mục
                    </FieldLabel>
                    <Input
                      id="ten"
                      {...field}
                      maxLength={100}
                      onChange={(e) => {
                        // Thêm mới: đường dẫn chạy theo tên. Đang sửa: giữ nguyên đường dẫn.
                        if (!category) onNameChange(e.target.value);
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
                name="groupId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="nhom" className={LABEL}>
                      Nhóm danh mục
                    </FieldLabel>
                    <FilterSelect
                      id="nhom"
                      label="Nhóm danh mục"
                      mobile={mobile}
                      className="@xl:w-full"
                      value={field.value || NO_GROUP}
                      onChange={(v) => field.onChange(v === NO_GROUP ? null : v)}
                      items={[{ value: NO_GROUP, label: "Không chọn nhóm" }, ...groups]}
                    />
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
                      readOnly={!!category}
                      maxLength={100}
                      aria-invalid={fieldState.invalid || undefined}
                      className={cn("font-mono", category && "text-muted-foreground", FOCUS)}
                    />
                    {fieldState.error ? (
                      <FieldError>{fieldState.error.message}</FieldError>
                    ) : (
                      <FieldDescription className="[overflow-wrap:anywhere]">
                        Trang danh mục: /san-pham/{field.value || "…"}
                        {category && ". Không đổi được ở đây."}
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
                      Ảnh
                    </FieldLabel>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                        {field.value ? (
                          <Image
                            src={field.value}
                            alt="Ảnh hiện tại"
                            width={96}
                            height={96}
                            sizes="96px"
                            className="size-24 object-cover"
                          />
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Chưa có
                          </span>
                        )}
                      </span>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        tabIndex={-1}
                        aria-label="Chọn ảnh danh mục"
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
              <Controller
                control={control}
                name="isFeatured"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor="noi-bat" className="font-normal">
                        Danh mục nổi bật
                      </FieldLabel>
                      <FieldDescription>Được ưu tiên ở các khối nổi bật trên website.</FieldDescription>
                    </FieldContent>
                    <Switch
                      id="noi-bat"
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                      className={FOCUS}
                    />
                  </Field>
                )}
              />
              <Controller
                control={control}
                name="isHidden"
                render={({ field }) => (
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor="an" className="font-normal">
                        Ẩn khỏi website
                      </FieldLabel>
                      <FieldDescription>Khách không thấy danh mục này.</FieldDescription>
                    </FieldContent>
                    <Switch
                      id="an"
                      checked={!!field.value}
                      onCheckedChange={field.onChange}
                      className={FOCUS}
                    />
                  </Field>
                )}
              />
            </FieldGroup>
          </Pane>

          <Pane title="SEO" description="Cách trang danh mục hiện trên Google. Để trống thì dùng tên danh mục.">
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

          <Pane title="Bài viết" description="Hiện ở cuối danh sách sản phẩm của danh mục.">
            <Controller
              control={control}
              name="content"
              render={({ field }) => (
                <RichTextField
                  label="Bài viết về danh mục"
                  value={field.value}
                  onChange={field.onChange}
                  uploadImage={(file) => uploadImageFile(file, "categories", file.name)}
                  placeholder="Viết về danh mục…"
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
          {category && (
            <div className="flex flex-col gap-2 rounded-xl bg-card p-6">
              <a
                href={`/san-pham/${category.slug}`}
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
                  Xoá danh mục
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
            <AlertDialogTitle>Xoá danh mục “{category?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Trang danh mục biến mất khỏi website ngay.
              {" "}
              {linkedNote(linked)}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="secondary" className={FOCUS}>
              Giữ lại
            </AlertDialogCancel>
            <Button variant="destructive" onClick={remove} disabled={removing} className={FOCUS}>
              {removing ? "Đang xoá…" : "Xoá danh mục"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
