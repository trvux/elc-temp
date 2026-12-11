import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { Resolver } from "react-hook-form";
import { toast } from "sonner";

import { convertToWebP } from "@/shared/lib/image";
import { uploadImageFile } from "@/shared/lib/upload-image";


import { createProjectSchema, EMPTY_FACTS, ProjectFacts, ProjectWithCategory, Json, ImageAsset, TitleAlign } from "../../domain";
import { createProjectAction, updateProjectAction } from "../actions";

export type ProjectFormValues = {
  title: string;
  titleAlign: TitleAlign;
  slug: string;
  description: unknown;
  images: ImageAsset[];
  isFeatured: boolean;
  isPublished: boolean;
  metaTitle: string;
  metaDescription: string;
  orderIndex: number;
  projectTypeId: string;
  serviceLine?: string;
  serviceIds: string[];
  categories: { id: string; condition: "new" | "used" }[];
  clientName: string;
  location: string;
  completedAt: string;
  testimonialQuote: string;
  testimonialAuthor: string;
  facts: ProjectFacts;
};

/** Giá trị đầu của form: theo dự án đang sửa, rỗng khi thêm mới (mới thì mặc định là nháp: xuất bản cần đủ số liệu, elc-go domain.PublishGaps). */
export function projectFormValues(project: ProjectWithCategory | "new" | null): ProjectFormValues {
  const p = project && project !== "new" ? project : null;
  return {
    title: p?.title ?? "",
    titleAlign: p?.titleAlign ?? "center",
    slug: p?.slug ?? "",
    description: p?.description ?? null,
    projectTypeId: p?.projectTypeId ?? "",
    serviceLine: p?.services?.[0]?.line ?? "",
    serviceIds: (p?.services ?? []).map((s) => s.id),
    categories: (p?.categories ?? []).map((c) => ({ id: c.id, condition: c.condition })),
    images: p?.images ?? [],
    isPublished: p?.isPublished ?? false,
    isFeatured: p?.isFeatured ?? false,
    metaTitle: p?.metaTitle ?? "",
    metaDescription: p?.metaDescription ?? "",
    orderIndex: p?.orderIndex ?? 0,
    clientName: p?.clientName ?? "",
    location: p?.location ?? "",
    completedAt: p?.completedAt ? p.completedAt.slice(0, 10) : "",
    testimonialQuote: p?.testimonialQuote ?? "",
    testimonialAuthor: p?.testimonialAuthor ?? "",
    facts: p?.facts ?? { ...EMPTY_FACTS },
  };
}

export function useProjectForm(
  activeProject: ProjectWithCategory | "new" | null,
  onClose: () => void
) {
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);

  const form = useForm<ProjectFormValues>({
    resolver: standardSchemaResolver(createProjectSchema) as unknown as Resolver<ProjectFormValues>,
    defaultValues: projectFormValues(activeProject),
  });

  const handleContentChange = (value: unknown) => {
    form.setValue("description", value, { shouldDirty: true, shouldValidate: true });
  };

  const saveMutation = useMutation({
    mutationFn: async (values: ProjectFormValues) => {
      const payloadValues = { ...values };
      delete payloadValues.serviceLine;
      const payload = {
        ...payloadValues,
        description: JSON.parse(JSON.stringify(payloadValues.description)) as Json,
        projectTypeId: payloadValues.projectTypeId || null,
        serviceIds: payloadValues.serviceIds || [],
        categories: payloadValues.categories || [],
        completedAt: payloadValues.completedAt
          ? new Date(payloadValues.completedAt).toISOString()
          : null,
      };

      if (activeProject && activeProject !== "new") {
        return updateProjectAction({
          ...payload,
          id: activeProject.id,
        });
      }
      return createProjectAction(payload);
    },
    onSuccess: (res) => {
      if (res.error) {
        toast.error(res.error);
        return;
      }
      toast.success(
        activeProject === "new" ? "Đã tạo dự án" : "Đã cập nhật dự án"
      );
      onClose();
      queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
  });

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploading(true);
    
    const uploaded: ImageAsset[] = [];
    for (const file of Array.from(files)) {
      try {
        const webpFile = await convertToWebP(file);
        const url = await uploadImageFile(webpFile, "projects", webpFile.name);
        uploaded.push({ url });
      } catch {
        toast.error(`Lỗi upload: ${file.name}`);
      }
    }
    
    const currentImages = form.getValues("images") || [];
    form.setValue("images", [...currentImages, ...uploaded]);
    setUploading(false);
    toast.success(`Đã upload ${uploaded.length} ảnh`);
  };

  return {
    form,
    saveMutation,
    handleUpload,
    handleContentChange,
    uploading,
  };
}
