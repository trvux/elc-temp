"use client";

import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";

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
import { Switch } from "@/shared/components/rex/ui/switch";
import { Textarea } from "@/shared/components/rex/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/shared/components/rex/ui/toggle-group";
import { generateSlug } from "@/shared/lib/helpers";
import { uploadImageFile } from "@/shared/lib/upload-image";
import { cn } from "@/shared/lib/utils";

import type { Branch } from "../../domain/types";
import { deleteBranchAction } from "../actions";
import { useBranchEditForm } from "../hooks/useBranchEditForm";
import { BranchImagePane } from "./branch-image-pane";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";
const ALIGNS = [
  { value: "left", label: "Trái" },
  { value: "center", label: "Giữa" },
  { value: "right", label: "Phải" },
];

/**
 * Trang thêm/sửa chi nhánh (khuôn Biểu mẫu chi tiết). Máy tính: cột phải dính (Lưu, xem trên web, xoá).
 * Điện thoại: một cột, thanh Lưu dính dưới.
 * Đường dẫn chỉ nhập lúc thêm; khi sửa chỉ đọc vì đổi đường dẫn phải kèm chuyển hướng (bảng `urls`).
 */
export function BranchEditor({
  branch,
  canDelete,
}: {
  branch: Branch | null;
  canDelete: boolean;
}) {
  const router = useRouter();
  const [removing, startRemoving] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const isNew = !branch;
  const { form, saveMutation } = useBranchEditForm(branch, () =>
    // Thêm xong về danh sách; sửa xong tải lại trang để dựng form theo dữ liệu đã lưu.
    branch ? router.refresh() : router.push("/admin/branches"),
  );
  const { control, formState, handleSubmit, reset, setValue, watch } = form;
  const dirty = formState.isDirty;
  const saving = saveMutation.isPending;
  const busy = saving || removing;
  const slug = watch("slug");

  const save = handleSubmit(
    (values) => saveMutation.mutate(values),
    (errors) =>
      toast.error(`Chưa lưu được: ${Object.values(errors)[0]?.message ?? "còn ô chưa hợp lệ"}.`),
  );

  function remove() {
    if (!branch) return;
    startRemoving(async () => {
      const res = await deleteBranchAction(branch.id);
      if (res.error) return void toast.error(res.error);
      toast.success("Đã xoá chi nhánh.");
      router.push("/admin/branches");
    });
  }

  const note = !dirty
    ? "Chưa có thay đổi."
    : branch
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
        {saving ? "Đang lưu…" : branch ? "Lưu thay đổi" : "Thêm chi nhánh"}
      </Button>
    </>
  );

  return (
    <>
      <div className="flex flex-col gap-2 px-3 pt-2 pb-3">
        <Link
          href="/admin/branches"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3 w-fit", FOCUS)}
        >
          <ArrowLeftIcon aria-hidden />
          Chi nhánh
        </Link>
        <h1 className="text-3xl font-normal tracking-tight text-pretty">
          {branch?.name ?? "Thêm chi nhánh"}
        </h1>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5 lg:flex-row lg:items-start">
        <div className="@container flex min-w-0 flex-1 flex-col gap-1.5">
          <form onSubmit={save} noValidate className="flex min-w-0 flex-col gap-1.5">
            <Pane title="Thông tin chính" description="Tên, đường dẫn, thứ tự và hiển thị trên website.">
              <FieldGroup className="gap-5">
                <Controller
                  control={control}
                  name="name"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid || undefined}>
                      <FieldLabel htmlFor="tieu-de" className={LABEL}>
                        Tên chi nhánh
                      </FieldLabel>
                      <Input
                        id="tieu-de"
                        {...field}
                        placeholder="VD: Văn phòng Quận 1"
                        onChange={(e) => {
                          // Thêm mới: đường dẫn chạy theo tiêu đề. Đang sửa: giữ nguyên đường dẫn.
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
                  name="nameAlign"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel className={LABEL}>Căn tên trên trang</FieldLabel>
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
                          Trang chi nhánh: /thong-tin/{field.value || "…"}
                          {!isNew && ". Không đổi được ở đây."}
                        </FieldDescription>
                      )}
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
                        <FieldDescription>Tắt thì chi nhánh ẩn khỏi khách.</FieldDescription>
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

            <Pane title="Liên hệ và địa chỉ" description="Hiện ở trang chi nhánh và dữ liệu có cấu trúc cho Google.">
              <FieldGroup className="gap-5">
                {(
                  [
                    { name: "phone", id: "dien-thoai", label: "Số điện thoại", ph: "0909 123 456", type: "tel" },
                    { name: "email", id: "email", label: "Email", ph: "contact@company.com", type: "email" },
                    { name: "provinceName", id: "tinh", label: "Tỉnh/thành", ph: "VD: Thành phố Hồ Chí Minh", type: "text" },
                    { name: "wardName", id: "phuong", label: "Phường/xã", ph: "VD: Phường Gò Vấp", type: "text" },
                    { name: "address", id: "dia-chi", label: "Số nhà, tên đường", ph: "Số 123, Đường ABC, Hẻm…", type: "text" },
                    { name: "postalCode", id: "buu-chinh", label: "Mã bưu chính", ph: "VD: 71424", type: "text" },
                  ] as const
                ).map(({ name, id, label, ph, type }) => (
                  <Controller
                    key={name}
                    control={control}
                    name={name}
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid || undefined}>
                        <FieldLabel htmlFor={id} className={LABEL}>
                          {label}
                        </FieldLabel>
                        <Input
                          id={id}
                          type={type}
                          {...field}
                          value={field.value ?? ""}
                          placeholder={ph}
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

            <BranchImagePane control={control} />

            <Pane title="Bản đồ" description="Link mở ứng dụng Bản đồ trên điện thoại và mã nhúng hiện bản đồ trên website.">
              <FieldGroup className="gap-5">
                <Controller
                  control={control}
                  name="mapsUrl"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid || undefined}>
                      <FieldLabel htmlFor="maps-url" className={LABEL}>
                        Link Google Maps
                      </FieldLabel>
                      <Input
                        id="maps-url"
                        {...field}
                        placeholder="https://maps.google.com/…"
                        aria-invalid={fieldState.invalid || undefined}
                        className={cn("font-mono", FOCUS)}
                      />
                      {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                    </Field>
                  )}
                />
                <Controller
                  control={control}
                  name="mapsEmbed"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid || undefined}>
                      <FieldLabel htmlFor="maps-embed" className={LABEL}>
                        Mã nhúng bản đồ (URL hoặc iframe)
                      </FieldLabel>
                      <Textarea
                        id="maps-embed"
                        {...field}
                        rows={2}
                        placeholder="Dán iframe hoặc URL từ Google Maps…"
                        onChange={(e) => {
                          const val = e.target.value;
                          // Dán nguyên iframe thì chỉ giữ địa chỉ src.
                          const match = val.match(/src="([^"]+)"/);
                          field.onChange(match ? match[1] : val);
                        }}
                        aria-invalid={fieldState.invalid || undefined}
                        className={cn("font-mono", FOCUS)}
                      />
                      {fieldState.error && <FieldError>{fieldState.error.message}</FieldError>}
                    </Field>
                  )}
                />
              </FieldGroup>
            </Pane>

            <Pane title="SEO" description="Cách chi nhánh hiện trên Google. Để trống thì dùng tiêu đề.">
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

            <Pane title="Giới thiệu chi nhánh" description="Phần giới thiệu hiện ở trang chi nhánh.">
              <Controller
                control={control}
                name="description"
                render={({ field }) => (
                  <RichTextField
                    label="Giới thiệu chi nhánh"
                    value={field.value}
                    onChange={(v) => setValue("description", v, { shouldDirty: true, shouldValidate: true })}
                    uploadImage={(file) => uploadImageFile(file, "branches", file.name)}
                    placeholder="Viết giới thiệu chi nhánh…"
                  />
                )}
              />
            </Pane>
          </form>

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
          {branch && (
            <div className="flex flex-col gap-2 rounded-xl bg-card p-6">
              <a
                href={`/thong-tin/${slug}`}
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
                  Xoá chi nhánh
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
            <AlertDialogTitle>Xoá chi nhánh “{branch?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>Chi nhánh biến mất khỏi website ngay.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="secondary" className={FOCUS}>
              Giữ lại
            </AlertDialogCancel>
            <Button variant="destructive" onClick={remove} disabled={removing} className={FOCUS}>
              {removing ? "Đang xoá…" : "Xoá chi nhánh"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
