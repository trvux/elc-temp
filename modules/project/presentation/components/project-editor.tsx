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

import type { ProjectWithCategory } from "../../domain/types";
import { deleteProjectAction } from "../actions";
import { useProjectForm } from "../hooks/useProjectForm";
import { ProjectFactsPanes } from "./project-facts-pane";
import { ProjectImagesPane } from "./project-images-pane";
import {
  type CategoryOption,
  ProjectEquipmentPane,
  ProjectServicesPane,
  type ProjectTypeOption,
  type ServiceOption,
} from "./project-links-panes";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";
const ALIGNS = [
  { value: "left", label: "Trái" },
  { value: "center", label: "Giữa" },
  { value: "right", label: "Phải" },
];

/**
 * Trang thêm/sửa dự án (khuôn Biểu mẫu chi tiết). Máy tính: cột phải dính (Lưu, xem trên web, xoá).
 * Điện thoại: một cột, thanh Lưu dính dưới.
 * Đường dẫn chỉ nhập lúc thêm; khi sửa chỉ đọc vì đổi đường dẫn phải kèm chuyển hướng (bảng `urls`).
 */
export function ProjectEditor({
  project,
  canDelete,
  projectTypes,
  categories,
  services,
}: {
  project: ProjectWithCategory | null;
  canDelete: boolean;
  projectTypes: ProjectTypeOption[];
  categories: CategoryOption[];
  services: ServiceOption[];
}) {
  const router = useRouter();
  const [removing, startRemoving] = useTransition();
  const [confirm, setConfirm] = useState(false);
  const { form, saveMutation, handleContentChange } = useProjectForm(
    project ?? "new",
    // Thêm xong về danh sách; sửa xong tải lại trang để dựng form theo dữ liệu đã lưu.
    () => (project ? router.refresh() : router.push("/admin/projects")),
  );
  const { control, formState, handleSubmit, reset, setValue, watch } = form;
  const dirty = formState.isDirty;
  const saving = saveMutation.isPending;
  const busy = saving || removing;
  const isNew = !project;

  const save = handleSubmit(
    (values) => saveMutation.mutate(values),
    (errors) =>
      toast.error(`Chưa lưu được: ${Object.values(errors)[0]?.message ?? "còn ô chưa hợp lệ"}.`),
  );

  function remove() {
    if (!project) return;
    startRemoving(async () => {
      const res = await deleteProjectAction(project.id);
      if (res.error) return void toast.error(res.error);
      toast.success("Đã xoá dự án.");
      router.push("/admin/projects");
    });
  }

  const note = !dirty
    ? "Chưa có thay đổi."
    : project
      ? "Có thay đổi chưa lưu. Lưu là lên website ngay."
      : "Chưa lưu. Dự án mới ở trạng thái ẩn cho tới khi bạn bật hiển thị.";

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
        {saving ? "Đang lưu…" : project ? "Lưu thay đổi" : "Thêm dự án"}
      </Button>
    </>
  );

  const slug = watch("slug");

  return (
    <>
      <div className="flex flex-col gap-2 px-3 pt-2 pb-3">
        <Link
          href="/admin/projects"
          className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ml-3 w-fit", FOCUS)}
        >
          <ArrowLeftIcon aria-hidden />
          Dự án
        </Link>
        <h1 className="text-3xl font-normal tracking-tight text-pretty">
          {project?.title ?? "Thêm dự án"}
        </h1>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5 lg:flex-row lg:items-start">
        <form onSubmit={save} noValidate className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Pane title="Thông tin chính" description="Tên, đường dẫn và hiển thị trên website.">
            <FieldGroup className="gap-5">
              <Controller
                control={control}
                name="title"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="ten" className={LABEL}>
                      Tên dự án
                    </FieldLabel>
                    <Input
                      id="ten"
                      {...field}
                      placeholder="VD: Lắp máy lạnh nhà anh Tuấn"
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
                    <FieldLabel className={LABEL}>Căn tiêu đề trên trang dự án</FieldLabel>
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
                        Trang dự án: /du-an/{field.value || "…"}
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
                      inputMode="numeric"
                      value={String(field.value ?? 0)}
                      onChange={(e) => field.onChange(Number(e.target.value.replace(/[^\d]/g, "")))}
                      className={cn("w-24 font-mono", FOCUS)}
                    />
                    <FieldDescription>Số nhỏ đứng trước.</FieldDescription>
                  </Field>
                )}
              />
              {(
                [
                  { name: "isPublished", id: "hien-thi", label: "Hiển thị trên website", hint: "Tắt thì dự án ẩn khỏi khách. Xuất bản cần đủ số liệu công trình." },
                  { name: "isFeatured", id: "noi-bat", label: "Dự án nổi bật", hint: "Được ưu tiên ở các khối nổi bật trên website." },
                ] as const
              ).map(({ name, id, label, hint }) => (
                <Controller
                  key={name}
                  control={control}
                  name={name}
                  render={({ field }) => (
                    <Field orientation="horizontal">
                      <FieldContent>
                        <FieldLabel htmlFor={id} className="font-normal">
                          {label}
                        </FieldLabel>
                        <FieldDescription>{hint}</FieldDescription>
                      </FieldContent>
                      <Switch id={id} checked={!!field.value} onCheckedChange={field.onChange} className={FOCUS} />
                    </Field>
                  )}
                />
              ))}
            </FieldGroup>
          </Pane>

          <ProjectImagesPane form={form} />
          <ProjectEquipmentPane form={form} isNew={isNew} projectTypes={projectTypes} categories={categories} />
          <ProjectServicesPane form={form} isNew={isNew} services={services} />
          <ProjectFactsPanes form={form} publishGaps={project?.publishGaps} />

          <Pane title="SEO" description="Cách trang dự án hiện trên Google. Để trống thì dùng tên dự án.">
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

          <Pane title="Nội dung" description="Bài viết chi tiết về dự án.">
            <Controller
              control={control}
              name="description"
              render={({ field }) => (
                <RichTextField
                  label="Nội dung chi tiết dự án"
                  value={field.value}
                  onChange={handleContentChange}
                  uploadImage={(file) => uploadImageFile(file, "projects", file.name)}
                  placeholder="Viết nội dung chi tiết dự án…"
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
          {project && (
            <div className="flex flex-col gap-2 rounded-xl bg-card p-6">
              <a
                href={`/du-an/${slug}`}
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
                  Xoá dự án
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
            <AlertDialogTitle>Xoá dự án “{project?.title}”?</AlertDialogTitle>
            <AlertDialogDescription>Dự án biến mất khỏi website ngay.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="secondary" className={FOCUS}>
              Giữ lại
            </AlertDialogCancel>
            <Button variant="destructive" onClick={remove} disabled={removing} className={FOCUS}>
              {removing ? "Đang xoá…" : "Xoá dự án"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
