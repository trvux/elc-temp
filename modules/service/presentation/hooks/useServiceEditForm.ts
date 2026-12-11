import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { briefLabels, cleanBriefFieldsForSave } from "../../domain/brief-fields";
import type {
  CreateServiceInput,
  ServiceWithRelations,
  UpdateServiceInput,
} from "../../domain/types";
import { createServiceAction, updateServiceAction } from "../actions";
import { serviceSchema, type ServiceFormValues } from "./useServiceForm";

/** Giá trị đầu của form: theo dịch vụ đang sửa, rỗng khi thêm mới. */
export function serviceFormValues(service: ServiceWithRelations | null): ServiceFormValues {
  return {
    title: service?.title ?? "",
    titleAlign: service?.titleAlign ?? "left",
    slug: service?.slug ?? "",
    line: service?.line ?? "dich-vu",
    labels: service?.labels ?? [],
    briefFields: service?.briefFields ?? [],
    categoryIds: service?.categoryIds ?? [],
    description: service?.description ?? null,
    content: service?.content ?? null,
    images: service?.images ?? [],
    metaTitle: service?.metaTitle ?? null,
    metaDescription: service?.metaDescription ?? null,
    isPublished: service?.isPublished ?? true,
    orderIndex: service?.orderIndex ?? 0,
  };
}

/** Form trang sửa dịch vụ (giao diện mới): cùng schema và cùng action với hộp thoại cũ. */
export function useServiceEditForm(service: ServiceWithRelations | null, onSaved: () => void) {
  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: serviceFormValues(service),
  });

  const saveMutation = useMutation({
    mutationFn: async (values: ServiceFormValues) => {
      // Mục để trống bị bỏ; nhãn câu hỏi gửi kèm để cột cũ `briefPrompts` vẫn khớp (như hộp thoại cũ).
      const briefFields = cleanBriefFieldsForSave(values.briefFields ?? []);
      const payload: CreateServiceInput = {
        ...values,
        briefFields,
        briefPrompts: briefLabels(briefFields),
        // Nội dung Tiptap phải qua JSON một vòng, không thì thuộc tính lồng (href của liên kết) rơi mất
        // khi gửi Server Action (xem useProductForm.ts).
        content: values.content == null ? values.content : JSON.parse(JSON.stringify(values.content)),
      };
      return service
        ? updateServiceAction({ ...payload, id: service.id } as UpdateServiceInput)
        : createServiceAction(payload);
    },
    onSuccess: (res) => {
      if (res.error) return void toast.error(res.error);
      toast.success(service ? "Đã cập nhật dịch vụ." : "Đã thêm dịch vụ.");
      onSaved();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Đã xảy ra lỗi"),
  });

  return { form, saveMutation };
}
