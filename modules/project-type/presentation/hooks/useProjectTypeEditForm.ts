import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useMutation } from "@tanstack/react-query";
import { type Resolver, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createProjectTypeSchema } from "../../domain/validators";
import type { Json, ProjectTypeWithCategories } from "../../domain/types";
import { createProjectTypeAction, updateProjectTypeAction } from "../actions";
import type { ProjectTypeFormValues } from "./useProjectTypeForm";

/** Giá trị đầu của form: theo loại đang sửa, rỗng khi thêm mới. */
export function projectTypeFormValues(t: ProjectTypeWithCategories | null): ProjectTypeFormValues {
  return {
    name: t?.name ?? "",
    slug: t?.slug ?? "",
    image: t?.image ?? null,
    metaTitle: t?.metaTitle ?? null,
    metaDescription: t?.metaDescription ?? null,
    isFeatured: t?.isFeatured ?? false,
    orderIndex: t?.orderIndex ?? 0,
    content: t?.content ?? null,
    categoryIds: (t?.categories ?? []).map((c) => c.id),
  };
}

/** Form trang sửa loại công trình (giao diện mới): cùng schema và cùng action với hộp thoại cũ. */
export function useProjectTypeEditForm(t: ProjectTypeWithCategories | null, onSaved: () => void) {
  const form = useForm<ProjectTypeFormValues>({
    resolver: standardSchemaResolver(createProjectTypeSchema) as unknown as Resolver<ProjectTypeFormValues>,
    defaultValues: projectTypeFormValues(t),
  });

  const saveMutation = useMutation({
    mutationFn: async (values: ProjectTypeFormValues) => {
      const payload = {
        name: values.name.trim(),
        slug: values.slug.trim(),
        image: values.image || null,
        metaTitle: values.metaTitle || null,
        metaDescription: values.metaDescription || null,
        isFeatured: !!values.isFeatured,
        orderIndex: Number(values.orderIndex || 0),
        // Nội dung Tiptap phải qua JSON một vòng, không thì thuộc tính lồng (href của liên kết) rơi mất
        // khi gửi Server Action (xem useProjectTypeForm.ts).
        content: values.content ? (JSON.parse(JSON.stringify(values.content)) as Json) : null,
        categoryIds: values.categoryIds ?? [],
      };
      return t ? updateProjectTypeAction({ id: t.id, ...payload }) : createProjectTypeAction(payload);
    },
    onSuccess: (res) => {
      if (res.error) return void toast.error(res.error);
      toast.success(t ? "Đã cập nhật loại công trình." : "Đã thêm loại công trình.");
      onSaved();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Đã xảy ra lỗi"),
  });

  return { form, saveMutation };
}
