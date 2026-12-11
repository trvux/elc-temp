import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import type { Resolver } from "react-hook-form";
import { toast } from "sonner";
import { useState } from "react";
import { convertToWebP } from "@/shared/lib/image";
import { uploadImageFile } from "@/shared/lib/upload-image";
import { generateSlug } from "@/shared/lib/helpers";

import { createCategorySchema, Category } from "../../domain";
import { createCategoryAction, updateCategoryAction } from "../actions";

export type CategoryFormValues = {
  name: string;
  groupId?: string | null;
  slug: string;
  imageUrl?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  isFeatured?: boolean;
  isHidden?: boolean;
  orderIndex?: number;
  content?: unknown;
};

/** Giá trị đầu của form: theo danh mục đang sửa, rỗng khi thêm mới. */
export function categoryFormValues(category: Category | "new" | null): CategoryFormValues {
  const c = category && category !== "new" ? category : null;
  return {
    name: c?.name ?? "",
    groupId: c?.groupId ?? null,
    slug: c?.slug ?? "",
    imageUrl: c?.imageUrl ?? "",
    metaTitle: c?.metaTitle ?? "",
    metaDescription: c?.metaDescription ?? "",
    isFeatured: !!c?.isFeatured,
    isHidden: !!c?.isHidden,
    orderIndex: c?.orderIndex ?? 0,
    content: c?.content ?? "",
  };
}

export function useCategoryForm(
  activeCategory: Category | "new" | null,
  onClose: () => void
) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const form = useForm<CategoryFormValues>({
    resolver: standardSchemaResolver(createCategorySchema) as unknown as Resolver<CategoryFormValues>,
    defaultValues: categoryFormValues(activeCategory),
  });

  const saveMutation = useMutation({
    mutationFn: async (values: CategoryFormValues) => {
      const trimmed = values.name.trim();
      const formattedName = trimmed ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : "";
      const finalSlug = (values.slug || "").trim() || generateSlug(formattedName);
      
      const payload = {
        name: formattedName,
        slug: finalSlug,
        groupId: values.groupId || null,
        imageUrl: values.imageUrl || null,
        metaTitle: values.metaTitle || null,
        metaDescription: values.metaDescription || null,
        isFeatured: !!values.isFeatured,
        isHidden: !!values.isHidden,
        orderIndex: Number(values.orderIndex || 0),
        // Tiptap JSON doesn't survive Next.js Server Action argument
        // serialization intact when passed straight from RHF's field value
        // — nested mark/node attrs (e.g. a link's href) silently disappear
        // en route to the server. A JSON round-trip forces a genuinely
        // plain value — see useProductForm.ts for the trace that found it.
        content: values.content ? JSON.parse(JSON.stringify(values.content)) : null,
      };

      if (activeCategory && activeCategory !== "new") {
        return updateCategoryAction({
          id: activeCategory.id,
          ...payload,
        });
      }
      return createCategoryAction(payload);
    },
    onSuccess: (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        activeCategory === "new" ? "Đã tạo danh mục mới" : "Đã cập nhật danh mục mới"
      );
      onClose();
      queryClient.invalidateQueries({ queryKey: ["categories-new"] });
      queryClient.invalidateQueries({ queryKey: ["project-types"] });
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const webpFile = await convertToWebP(file);
      const url = await uploadImageFile(webpFile, "categories", webpFile.name);
      form.setValue("imageUrl", url);
      toast.success("Đã tải lên ảnh đại diện");
    } catch {
      toast.error(`Lỗi upload: ${file.name}`);
    } finally {
      setUploading(false);
    }
  };

  const onNameChange = (newName: string) => {
    const currentName = form.getValues("name");
    const currentSlug = form.getValues("slug");
    
    form.setValue("name", newName);
    
    const previousNameSlug = generateSlug(currentName);
    if (!currentSlug || currentSlug === previousNameSlug) {
      form.setValue("slug", generateSlug(newName));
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
