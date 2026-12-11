import { standardSchemaResolver } from "@hookform/resolvers/standard-schema";
import { useMutation } from "@tanstack/react-query";
import { type Resolver, useForm } from "react-hook-form";
import { toast } from "sonner";

import { createPageSchema, type Json, type Page } from "../../domain";
import { createPageAction, updatePageAction } from "../actions";
import type { PageFormValues } from "./usePageForm";

/** Giá trị đầu của form: theo trang đang sửa, rỗng khi thêm mới. */
export function pageFormValues(p: Page | null): PageFormValues {
  return {
    title: p?.title ?? "",
    titleAlign: p?.titleAlign ?? "center",
    slug: p?.slug ?? "",
    content: p?.content ?? null,
    isPublished: p?.isPublished ?? true,
    metaTitle: p?.metaTitle ?? "",
    metaDescription: p?.metaDescription ?? "",
    orderIndex: p?.orderIndex ?? 0,
  };
}

/** Form trang sửa trang tĩnh (giao diện mới): cùng schema và cùng action với hộp thoại cũ. */
export function usePageEditForm(p: Page | null, onSaved: () => void) {
  const form = useForm<PageFormValues>({
    resolver: standardSchemaResolver(createPageSchema) as unknown as Resolver<PageFormValues>,
    defaultValues: pageFormValues(p),
  });

  const saveMutation = useMutation({
    mutationFn: async (values: PageFormValues) => {
      const payload = {
        ...values,
        // Nội dung Tiptap phải qua JSON một vòng, không thì thuộc tính lồng (href của liên kết) rơi mất
        // khi gửi Server Action (xem usePageForm.ts).
        content: JSON.parse(JSON.stringify(values.content ?? {})) as Json,
      };
      return p ? updatePageAction({ ...payload, id: p.id }) : createPageAction(payload);
    },
    onSuccess: (res) => {
      if (res.error) return void toast.error(res.error);
      toast.success(p ? "Đã cập nhật trang." : "Đã thêm trang.");
      onSaved();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Đã xảy ra lỗi"),
  });

  return { form, saveMutation };
}
