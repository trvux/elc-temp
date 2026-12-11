import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type { z } from "zod";

import { convertToWebP } from "@/shared/lib/image";
import { uploadImageFile } from "@/shared/lib/upload-image";
import { generateSlug } from "@/shared/lib/helpers";

import { createBrandSchema, Brand, CreateBrandInput, UpdateBrandInput } from "../../domain";
import { createBrandAction, updateBrandAction } from "../actions";

export type BrandFormValues = z.infer<typeof createBrandSchema>;

/** Giá trị đầu của form: theo thương hiệu đang sửa, rỗng khi thêm mới. */
export function brandFormValues(brand: Brand | "new" | null): BrandFormValues {
  const b = brand && brand !== "new" ? brand : null;
  return {
    name: b?.name ?? "",
    slug: b?.slug ?? "",
    logoUrl: b?.logoUrl ?? "",
    isFeatured: !!b?.isFeatured,
    orderIndex: b?.orderIndex ?? 0,
    metaTitle: b?.metaTitle ?? "",
    metaDescription: b?.metaDescription ?? "",
    content: b?.content ?? "",
    warrantyPolicy: b?.warrantyPolicy ?? "",
  };
}

export function useBrandForm(
  activeBrand: Brand | "new" | null,
  onClose: () => void
) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const form = useForm<BrandFormValues>({
    resolver: standardSchemaResolver(createBrandSchema),
    defaultValues: brandFormValues(activeBrand),
  });

  const saveMutation = useMutation({
    mutationFn: async (values: BrandFormValues) => {
      // content (Tiptap JSON) doesn't survive Next.js Server Action argument
      // serialization intact when passed straight from RHF's field value —
      // nested mark/node attrs (e.g. a link's href) silently disappear en
      // route to the server. A JSON round-trip forces a genuinely plain
      // value that serializes correctly — see useProductForm.ts for the
      // same fix with the trace that found it.
      const payload = {
        ...values,
        content: values.content ? JSON.parse(JSON.stringify(values.content)) : null,
      };
      if (activeBrand && activeBrand !== "new") {
        return updateBrandAction({
          ...payload,
          id: activeBrand.id,
        } as UpdateBrandInput);
      }
      return createBrandAction(payload as CreateBrandInput);
    },
    onSuccess: (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        activeBrand === "new" ? "Đã tạo thương hiệu" : "Đã cập nhật thương hiệu"
      );
      onClose();
      queryClient.invalidateQueries({ queryKey: ["brands"] });
    },
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);

    try {
      const webpFile = await convertToWebP(file);
      const url = await uploadImageFile(webpFile, "brands", webpFile.name);
      form.setValue("logoUrl", url);
      toast.success("Đã tải logo lên thành công");
    } catch {
      toast.error("Lỗi upload logo");
    } finally {
      setUploading(false);
    }
  };

  const onNameChange = (name: string) => {
    const currentSlug = form.getValues("slug");
    const oldName = form.getValues("name");
    form.setValue("name", name);
    // Auto-gen slug nếu:
    // 1. Đang tạo mới, hoặc
    // 2. Đang sửa và slug hiện tại vẫn match với slug được gen từ name cũ
    //    (tức là user chưa tự sửa slug thủ công)
    if (activeBrand === "new" || currentSlug === generateSlug(oldName)) {
      form.setValue("slug", generateSlug(name));
    }
  };

  return {
    form,
    saveMutation,
    handleUpload,
    uploading,
    onNameChange,
  };
}
