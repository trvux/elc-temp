"use client";

import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { CameraIcon } from "lucide-react";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { AuthUser, updateProfileAction, UpdateProfileInput, updateProfileSchema } from "@/modules/auth";
import { roleLabel } from "@/shared/lib/admin-nav";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/rex/ui/avatar";
import { Button } from "@/shared/components/rex/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/components/rex/ui/field";
import { Input } from "@/shared/components/rex/ui/input";
import { Spinner } from "@/shared/components/rex/ui/spinner";
import { convertToWebP } from "@/shared/lib/image";
import { cn } from "@/shared/lib/utils";
import { uploadImageFile } from "@/shared/lib/upload-image";

const FOCUS =
  "focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-focus";
const LABEL = "font-normal text-muted-foreground";

/**
 * Tài khoản của tôi, giao diện mới (elc-temp#235): cùng action, cùng kiểm hợp lệ, cùng thông báo
 * với bản cũ (account-form.tsx). Lưu chỉ bật khi có thay đổi. `children` là khối Zalo.
 */
export default function AccountFormRex({ user, children }: { user: AuthUser; children?: React.ReactNode }) {
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Tài khoản tạo bằng Google/magic link không có username (như bản cũ).
  const displayName = user.name || user.username || user.email;

  const form = useForm<UpdateProfileInput>({
    resolver: standardSchemaResolver(updateProfileSchema),
    defaultValues: { name: user.name, email: user.email, avatarUrl: user.avatarUrl },
    mode: "onTouched",
  });

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Vui lòng chọn tệp tin hình ảnh");
      return;
    }
    setUploadingAvatar(true);
    try {
      const webpFile = await convertToWebP(file);
      const url = await uploadImageFile(webpFile, "avatars", webpFile.name);
      setAvatarUrl(url);
      form.setValue("avatarUrl", url, { shouldDirty: true });
      toast.success("Đã tải ảnh lên — nhấn Lưu thay đổi để hoàn tất");
    } catch (err) {
      console.error("[AccountFormRex] avatar upload error:", err);
      toast.error("Không thể tải ảnh lên, vui lòng thử lại");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function onSubmit(values: UpdateProfileInput) {
    setSavingProfile(true);
    const { error } = await updateProfileAction(values);
    setSavingProfile(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success("Đã cập nhật thông tin tài khoản");
    form.reset(values);
  }

  return (
    <>
      <div className="flex flex-col gap-1 px-3 pt-2 pb-3">
        <h1 className="text-3xl font-normal tracking-tight">Tài khoản của tôi</h1>
        <p className="text-sm text-muted-foreground">{roleLabel(user.role)}. Quản lý thông tin cá nhân của bạn.</p>
      </div>

      <div className="@container flex max-w-2xl min-w-0 flex-col gap-1.5">
        <Pane title="Thông tin cá nhân" description="Tên hiển thị, email và ảnh đại diện của bạn.">
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
            <FieldGroup>
              <div className="flex items-center gap-4">
                <Avatar className="size-16">
                  <AvatarImage src={avatarUrl} alt={displayName} />
                  <AvatarFallback>{displayName.slice(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <Button type="button" variant="secondary" size="sm" disabled={uploadingAvatar} className={FOCUS}
                    onClick={() => document.getElementById("avatar-upload")?.click()}>
                    {uploadingAvatar ? <Spinner /> : <CameraIcon aria-hidden />}
                    {uploadingAvatar ? "Đang tải ảnh" : "Đổi ảnh"}
                  </Button>
                  <input id="avatar-upload" type="file" accept="image/*" className="sr-only" tabIndex={-1} disabled={uploadingAvatar} onChange={handleAvatarChange} />
                </div>
              </div>

              <Controller
                control={form.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="name" className={LABEL}>Tên hiển thị</FieldLabel>
                    <Input id="name" aria-invalid={fieldState.invalid || undefined} {...field} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />
              <Controller
                control={form.control}
                name="email"
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid || undefined}>
                    <FieldLabel htmlFor="email" className={LABEL}>Email</FieldLabel>
                    <Input id="email" type="email" aria-invalid={fieldState.invalid || undefined} {...field} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <div className="flex justify-end">
                <Button type="submit" disabled={savingProfile || uploadingAvatar || !form.formState.isDirty} className={cn(FOCUS)}>
                  {savingProfile ? "Đang lưu…" : "Lưu thay đổi"}
                </Button>
              </div>
            </FieldGroup>
          </form>
        </Pane>
        {children}
      </div>
    </>
  );
}
