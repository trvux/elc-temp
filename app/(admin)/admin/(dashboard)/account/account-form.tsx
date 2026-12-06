"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { toast } from "sonner";
import { Camera, Spinner } from "@phosphor-icons/react";

import {
  AuthUser,
  updateProfileAction,
  UpdateProfileInput,
  updateProfileSchema,
} from "@/modules/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/components/ui/avatar";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { Separator } from "@/shared/components/ui/separator";
import { convertToWebP } from "@/shared/lib/image";
import { uploadImageFile } from "@/shared/lib/upload-image";

export default function AccountForm({
  user,
  children,
}: {
  user: AuthUser;
  children?: React.ReactNode;
}) {
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // username is empty for any account created via Google/magic-link (see
  // domain.NewOAuthUser on the Go side) — including a staff account
  // promoted straight from a member, which never went through the old
  // invite flow that used to set one.
  const displayName = user.name || user.username || user.email;

  const profileForm = useForm<UpdateProfileInput>({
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
      profileForm.setValue("avatarUrl", url, { shouldDirty: true });
      toast.success("Đã tải ảnh lên — nhấn Lưu thay đổi để hoàn tất");
    } catch (err) {
      console.error("[AccountForm] avatar upload error:", err);
      toast.error("Không thể tải ảnh lên, vui lòng thử lại");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function onSubmitProfile(values: UpdateProfileInput) {
    setSavingProfile(true);
    const { error } = await updateProfileAction(values);
    setSavingProfile(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success("Đã cập nhật thông tin tài khoản");
  }

  return (
    <div className="max-w-2xl pb-20 space-y-8">
      <div>
        <h1 className="type-title">Tài khoản của tôi</h1>
        <p className="type-body-sm text-muted-foreground">
          Quản lý thông tin cá nhân của bạn.
        </p>
      </div>

      <Card className="overflow-hidden border-border/40 shadow-sm rounded-2xl">
        <CardHeader className="bg-muted/30">
          <CardTitle className="type-heading">Thông tin cá nhân</CardTitle>
          <CardDescription className="type-body-sm">
            Tên hiển thị, email và ảnh đại diện của bạn.
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent className="p-6">
          <form onSubmit={profileForm.handleSubmit(onSubmitProfile)}>
            <FieldGroup>
              <div className="relative w-fit">
                <Avatar className="h-20 w-20 rounded-full border">
                  <AvatarImage src={avatarUrl} alt={displayName} />
                  <AvatarFallback className="rounded-full type-body">
                    {displayName.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <label
                  htmlFor="avatar-upload"
                  className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm cursor-pointer hover:bg-primary/90 transition-colors"
                >
                  {uploadingAvatar ? (
                    <Spinner className="size-3.5 animate-spin" />
                  ) : (
                    <Camera className="size-3.5" />
                  )}
                  <input
                    id="avatar-upload"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={uploadingAvatar}
                    onChange={handleAvatarChange}
                  />
                </label>
              </div>

              <Controller
                control={profileForm.control}
                name="name"
                render={({ field, fieldState }) => (
                  <Field>
                    <FieldLabel htmlFor="name">Tên hiển thị</FieldLabel>
                    <Input id="name" {...field} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <Controller
                control={profileForm.control}
                name="email"
                render={({ field, fieldState }) => (
                  <Field>
                    <FieldLabel htmlFor="email">Email</FieldLabel>
                    <Input id="email" type="email" {...field} />
                    <FieldError errors={[fieldState.error]} />
                  </Field>
                )}
              />

              <div className="flex justify-end">
                <Button type="submit" disabled={savingProfile}>
                  {savingProfile ? "Đang lưu..." : "Lưu thay đổi"}
                </Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>

      {children}
    </div>
  );
}
